#!/bin/bash
DIR="$(cd "$(dirname "$0")" && pwd)"
DEST="$HOME/Library/Application Support/Adobe/CEP/extensions/com.tempelkan.objek"
echo "Menyalin extension ke: $DEST"
rm -rf "$DEST"
mkdir -p "$DEST"
cp -R "$DIR/TempelkanObjek/." "$DEST/"
for v in 9 10 11 12; do defaults write com.adobe.CSXS.$v PlayerDebugMode 1; done
echo
echo "Selesai. Restart Illustrator lalu buka: Window > Extensions > Tempelkan Objek"
