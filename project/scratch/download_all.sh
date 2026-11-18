#!/usr/bin/env bash
set -e

DIR="cms/data/uploads"
BASE="https://elian.neftis.tv/wp-content/uploads"

IMAGES=(
  "verity-la-sombra-del-engano-thumbnail.jpg"
  "vertigo2-punto-muerto-thumbnail.jpg"
  "relajadas-y-muy-peligrosas-thumbnail.jpg"
  "el-corazon-de-la-bestia-thumbnail.jpg"
  "resident-evil-noche-cero-thumbnail.jpg"
  "codigo-venganza-thumbnail.jpg"
  "zona-cero-thumbnail.jpg"
  "la-guerra-de-los-ultimos-thumbnail.jpg"
  "coyote-vs-acme-thumbnail.jpg"
  "el-final-de-la-calle-oak-thumbnail.jpg"
)

for img in "${IMAGES[@]}"; do
  target="$DIR/$img"
  echo "Downloading $img..."
  if curl -sL -f -o "$target" "$BASE/$img"; then
    echo "  -> OK: $img ($(stat -c%s "$target") bytes)"
  else
    # fallback to -400x250 variant
    root="${img%.*}"
    ext="${img##*.}"
    fallback="$BASE/${root}-400x250.${ext}"
    echo "  -> Retrying fallback: $fallback"
    curl -sL -f -o "$target" "$fallback"
    echo "  -> Fallback OK: $img ($(stat -c%s "$target") bytes)"
  fi
done

echo "All images downloaded successfully."
ls -lh "$DIR"/*thumbnail.jpg
