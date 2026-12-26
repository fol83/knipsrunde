#!/bin/sh
# Baut einen Ordner, den Home Assistant ohne GitHub als lokale App installieren kann:
# sh werkzeug/ha-lokal.sh [Zielordner]   Danach nach /addons (Freigabe "addons") kopieren.
set -eu
cd "$(dirname "$0")/.."
Z="${1:-./ha-lokal}/knipsrunde"
rm -rf "$Z"; mkdir -p "$Z"
cp -r knipsrunde/. server public package.json package-lock.json LICENSE Dockerfile "$Z"/
sed -i -e '/^image:/d' -e 's/^name: Knipsrunde$/name: Knipsrunde (lokal)/' "$Z/config.yaml"
echo "Fertig: $Z"
