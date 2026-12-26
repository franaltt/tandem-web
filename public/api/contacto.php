<?php
/* Formulario de contacto de tandemstudiodev.com.
   Recibe JSON por POST, valida, frena bots (honeypot + límites de envío)
   y manda el aviso por email. Responde siempre JSON: { ok } o { error, campo? }. */

declare(strict_types=1);

const DESTINO = 'tandemstudiodev@gmail.com';
const REMITENTE = 'contact@tandemstudiodev.com';
const ORIGEN = 'https://tandemstudiodev.com';
const MAX_POR_HORA = 5;        // por IP
const MAX_GLOBAL_HORA = 30;    // entre todas las IP (si llega una ola de spam)

header_remove('X-Powered-By');
header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store');

function responder(int $codigo, array $datos): void {
  http_response_code($codigo);
  echo json_encode($datos, JSON_UNESCAPED_UNICODE);
  exit;
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') responder(405, ['error' => 'Método no permitido']);

// Solo desde la propia web (frena el POST cruzado desde navegadores;
// para clientes que no son navegadores, la defensa son los límites de abajo)
$origen = $_SERVER['HTTP_ORIGIN'] ?? '';
if ($origen !== '' && !in_array($origen, [ORIGEN, 'https://www.tandemstudiodev.com'], true)) {
  responder(403, ['error' => 'Origen no permitido']);
}

$crudo = file_get_contents('php://input', false, null, 0, 20001);
if ($crudo === false || strlen($crudo) > 20000) responder(400, ['error' => 'Datos inválidos']);
$d = json_decode($crudo, true, 8);
if (!is_array($d)) responder(400, ['error' => 'Datos inválidos']);

// Trampa para bots: si viene completo, se responde ok sin enviar nada
if (!empty($d['bot-field'])) responder(200, ['ok' => true]);

// Solo texto: cualquier otro tipo (array, número, objeto) cuenta como vacío,
// y se quitan los caracteres de control (incluido el byte NUL)
$texto = static function ($v): string {
  if (!is_string($v) || !mb_check_encoding($v, 'UTF-8')) return '';
  return preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/u', '', $v) ?? '';
};
// Campos de una línea: sin saltos ni espacios repetidos
$linea = static fn($v, int $max): string => mb_substr(trim(preg_replace('/\s+/u', ' ', $texto($v)) ?? ''), 0, $max);

$nombre = $linea($d['nombre'] ?? '', 80);
$email = $linea($d['email'] ?? '', 120);
$empresa = $linea($d['empresa'] ?? '', 120);
$idioma = ($d['idioma'] ?? 'es') === 'en' ? 'en' : 'es';
$necesita = is_array($d['necesita'] ?? null)
  ? implode(', ', array_filter(array_slice(array_map(fn($n) => $linea($n, 30), array_values($d['necesita'])), 0, 6)))
  : '';
$mensaje = mb_substr(trim(str_replace("\r\n", "\n", $texto($d['mensaje'] ?? ''))), 0, 3000);

if ($nombre === '') responder(422, ['error' => 'Falta el nombre', 'campo' => 'nombre']);
if (!filter_var($email, FILTER_VALIDATE_EMAIL)) responder(422, ['error' => 'Email inválido', 'campo' => 'email']);
if (mb_strlen($mensaje) < 10) responder(422, ['error' => 'El mensaje es muy corto', 'campo' => 'mensaje']);

/* Límites de envío. Un archivo por IP (nombre = hash, sin la IP en claro) y uno
   global, en una carpeta privada fuera de public_html. Se leen y escriben con
   candado exclusivo: así varias peticiones simultáneas no pueden saltearlo. */
function carpetaLimites(): string {
  $privada = dirname(__DIR__, 2) . '/.tandem-limite';
  if (is_dir($privada) || @mkdir($privada, 0700)) return $privada;
  $tmp = sys_get_temp_dir() . '/tandem-limite-' . substr(hash('sha256', __FILE__), 0, 12);
  if (is_dir($tmp) || @mkdir($tmp, 0700)) return $tmp;
  return sys_get_temp_dir();
}

/** Suma un envío si hay cupo. Devuelve false si se pasó del límite. */
function contar(string $archivo, int $max, int $ahora): bool {
  $f = @fopen($archivo, 'c+');
  if (!$f) return true; // sin archivo no se puede limitar: no bloqueamos a un cliente real
  try {
    if (!flock($f, LOCK_EX)) return true;
    $marcas = json_decode(stream_get_contents($f) ?: '[]', true);
    $marcas = array_values(array_filter(is_array($marcas) ? $marcas : [], fn($t) => is_int($t) && $t > $ahora - 3600));
    if (count($marcas) >= $max) return false;
    $marcas[] = $ahora;
    ftruncate($f, 0);
    rewind($f);
    fwrite($f, json_encode($marcas));
    fflush($f);
    return true;
  } finally {
    flock($f, LOCK_UN);
    fclose($f);
  }
}

$dir = carpetaLimites();
$ahora = time();
$ip = $_SERVER['REMOTE_ADDR'] ?? '0';
if (!contar($dir . '/ip-' . hash('sha256', $ip . __FILE__), MAX_POR_HORA, $ahora)
  || !contar($dir . '/global', MAX_GLOBAL_HORA, $ahora)) {
  responder(429, ['error' => 'Demasiados envíos, prueba más tarde']);
}
// Limpieza ocasional: archivos de IP de más de un día
if (random_int(1, 50) === 1) {
  foreach (glob($dir . '/ip-*') ?: [] as $viejo) {
    if (@filemtime($viejo) < $ahora - 86400) @unlink($viejo);
  }
}

$cuerpo = "Nueva solicitud desde tandemstudiodev.com\n\n"
  . "Nombre: $nombre\n"
  . "Email: $email\n"
  . "Empresa o web: " . ($empresa ?: '—') . "\n"
  . "Necesita: " . ($necesita ?: '—') . "\n"
  . "Idioma: $idioma\n\n"
  . "Proyecto:\n" . wordwrap($mensaje, 900, "\n", true) . "\n";

$asunto = mb_encode_mimeheader("Nueva solicitud: $nombre", 'UTF-8', 'B', "\r\n");
$cabeceras = implode("\r\n", [
  'From: Tandem <' . REMITENTE . '>',
  'Reply-To: ' . $email,
  'MIME-Version: 1.0',
  'Content-Type: text/plain; charset=UTF-8',
  'Content-Transfer-Encoding: 8bit',
]);

try {
  $enviado = @mail(DESTINO, $asunto, $cuerpo, $cabeceras, '-f' . REMITENTE);
} catch (\Throwable $e) {
  $enviado = false;
}
if (!$enviado) {
  error_log('[contacto] mail() falló');
  responder(502, ['error' => 'No se pudo enviar']);
}
responder(200, ['ok' => true]);
