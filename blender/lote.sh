set -e
cd "$(dirname "$0")"; mkdir -p final
[ -f leyenda.png ] || rsvg-convert -w 2048 -h 2048 leyenda.svg -o leyenda.png
R() { python3 escena.py "$@" 2>&1 | grep -E "OK|Error" ; }
R final/d0.png 2400 1500 64 0 desktop
for p in 1 2 3; do R final/d$p.png 2400 1500 64 $(python3 -c "print($p/3)") desktop 0.25 0.80 0.16 0.94; done
R final/m0.png 1080 1920 64 0 movil
for p in 1 2 3; do R final/m$p.png 1080 1920 64 $(python3 -c "print($p/3)") movil 0.10 0.92 0.30 0.80; done
echo LISTO
