import urllib.request
import os

images = [
    "verity-la-sombra-del-engano-thumbnail.jpg",
    "vertigo2-punto-muerto-thumbnail.jpg",
    "relajadas-y-muy-peligrosas-thumbnail.jpg",
    "el-corazon-de-la-bestia-thumbnail.jpg",
    "resident-evil-noche-cero-thumbnail.jpg",
    "codigo-venganza-thumbnail.jpg",
    "zona-cero-thumbnail.jpg",
    "la-guerra-de-los-ultimos-thumbnail.jpg",
    "coyote-vs-acme-thumbnail.jpg",
    "el-final-de-la-calle-oak-thumbnail.jpg"
]

base_url = "https://elian.neftis.tv/wp-content/uploads/"
target_dir = "cms/data/uploads"

headers = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
}

for img_name in images:
    target_path = os.path.join(target_dir, img_name)
    primary_url = base_url + img_name
    
    name_root, ext = os.path.splitext(img_name)
    fallback_url = f"{base_url}{name_root}-400x250{ext}"
    
    downloaded = False
    for url in [primary_url, fallback_url]:
        try:
            print(f"Trying to download: {url} -> {target_path}")
            req = urllib.request.Request(url, headers=headers)
            with urllib.request.urlopen(req, timeout=15) as response:
                if response.status == 200:
                    data = response.read()
                    with open(target_path, "wb") as f:
                        f.write(data)
                    print(f"Successfully downloaded {len(data)} bytes from {url}")
                    downloaded = True
                    break
        except Exception as e:
            print(f"Failed {url}: {e}")
            
    if not downloaded:
        print(f"ERROR: Could not download {img_name}")

print("Download script finished.")
