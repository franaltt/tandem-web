<?php
/* Formulario de contacto de tandemstudiodev.com.
   Recibe JSON por POST, valida, frena bots (honeypot + límite por IP)
   y manda el aviso por email. Responde siempre JSON: { ok } o { error }. */

declare(strict_types=1);

const DESTINO = 'tandemstudiodev@gmail.com';
const REMITENTE = 'contact@tandemstudiodev.com';
const ORIGEN = 'https://tandemstudiodev.com';
const MAX_POR_HORA = 5;

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');

function responder(int $codigo, array $datos): void {
  http_response_code($codigo);
  echo json_encode($datos, JSON_UNESCAPED_UNICODE);
  exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') responder(405, ['error' => 'Método no permitido']);

// Solo desde la propia web
$origen = $_SERVER['HTTP_ORIGIN'] ?? '';
if ($origen !== '' && !in_array($origen, [ORIGEN, 'https://www.tandemstudiodev.com'], true)) {
  responder(403, ['error' => 'Origen no permitido']);
}

$crudo = file_get_contents('php://input', false, null, 0, 20000);
$d = json_decode($crudo ?: '', true);
if (!is_array($d)) responder(400, ['error' => 'Datos inválidos']);

// Trampa para bots: si viene completo, se responde ok sin enviar nada
if (!empty($d['bot-field'])) responder(200, ['ok' => true]);

$limpiar = fn($v, int $max) => mb_substr(trim(preg_replace('/[\r\n]+/', ' ', (string)($v ?? ''))), 0, $max);
$nombre = $limpiar($d['nombre'] ?? '', 80);
$email = $limpiar($d['email'] ?? '', 120);
$empresa = $limpiar($d['empresa'] ?? '', 120);
$idioma = ($d['idioma'] ?? 'es') === 'en' ? 'en' : 'es';
$necesita = is_array($d['necesita'] ?? null)
  ? implode(', ', array_slice(array_map(fn($n) => $limpiar($n, 30), $d['necesita']), 0, 6))
  : '';
$mensaje = mb_substr(trim((string)($d['mensaje'] ?? '')), 0, 3000);

if ($nombre === '' || !filter_var($email, FILTER_VALIDATE_EMAIL) || mb_strlen($mensaje) < 10) {
  responder(422, ['error' => 'Revisa los campos del formulario']);
}

// Límite de envíos por IP (archivo temporal, sin guardar datos personales en claro)
$ip = $_SERVER['REMOTE_ADDR'] ?? '0';
$archivo = sys_get_temp_dir() . '/tandem-contacto-' . hash('sha256', $ip . __FILE__);
$ahora = time();
$marcas = array_filter(
  json_decode(@file_get_contents($archivo) ?: '[]', true) ?: [],
  fn($t) => is_int($t) && $t > $ahora - 3600
);
if (count($marcas) >= MAX_POR_HORA) responder(429, ['error' => 'Demasiados envíos, prueba más tarde']);
$marcas[] = $ahora;
@file_put_contents($archivo, json_encode(array_values($marcas)), LOCK_EX);

$cuerpo = "Nueva solicitud desde tandemstudiodev.com\n\n"
  . "Nombre: $nombre\n"
  . "Email: $email\n"
  . "Empresa o web: " . ($empresa ?: '—') . "\n"
  . "Necesita: " . ($necesita ?: '—') . "\n"
  . "Idioma: $idioma\n\n"
  . "Proyecto:\n$mensaje\n";

$asunto = '=?UTF-8?B?' . base64_encode("Nueva solicitud: $nombre") . '?=';
$cabeceras = implode("\r\n", [
  'From: Tandem <' . REMITENTE . '>',
  'Reply-To: ' . $email,
  'MIME-Version: 1.0',
  'Content-Type: text/plain; charset=UTF-8',
  'Content-Transfer-Encoding: 8bit',
]);

$enviado = @mail(DESTINO, $asunto, $cuerpo, $cabeceras, '-f' . REMITENTE);
if (!$enviado) {
  error_log('[contacto] mail() falló');
  responder(502, ['error' => 'No se pudo enviar']);
}
responder(200, ['ok' => true]);
