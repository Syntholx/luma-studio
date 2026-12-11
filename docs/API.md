# Lokalne API katalogu

Next.js udostepnia sklep i API na tym samym porcie. Instrukcja uruchomienia jest w [README](../README.md#run-locally).

## Kontrakt

- GET /api/products:200 application/json, tablica Sol/Aura/Luna.
- GET /api/products/{slug}:200 z produktem, brak:404 application/problem+json.
- Zapis katalogu nieobsługiwany:405. Bez paginacji, filtrowania serwerowego i totalCount.

Produkt: id:number, name:string, category:string, price:number,
description:string, slug:string, imageUrl:string, imageAlt:string, variants:tablica.
imageUrl to ścieżka od korzenia frontendu, np. /images/products/aura-bracelet.webp.
Pliki WebP znajdują się w `frontend-next/public/images/products/`. Pole imageAlt opisuje
zdjęcie. Obrazy są wygenerowanymi przez AI ilustracjami fikcyjnych produktów.
Wspólny obraz awaryjny: /images/products/product-fallback.webp (pudełko na biżuterię).
Wersje WebP: 960×960, jakość82, przygotowane przez sharp-cli bez nowej zależności
projektu. Cztery pliki razem86342 bajty zamiast7307038 bajtów PNG (około98,8% mniej).
Oryginały PNG przechowywane są w assets/source-images/products, poza public.
Nie są kopiowane do buildu frontendu; pozostają źródłem do przyszłej kompresji.
Wariant: id:number, size:string, price:number, isAvailable:boolean.
JSON camelCase, ceny EUR jako liczby, nie tekst waluty.
ID i dane odpowiadają frontend-next/types/products.ts. Slugi porównywane dokładnie.
Price produktu to bazowa cena katalogowa; cena wariantu dotyczy pozycji koszyka.
Serwer weryfikuje warianty i wylicza ceny podczas zapisu zamówienia.

Aura ma id1, warianty204/S/89.50/dostępny,202/M/94.50/dostępny,
203/L/89.50/niedostępny. Endpoint przykładowy: /api/products/aura-bracelet.

## Testy

W katalogu `frontend-next` uruchom `npm run build` i `npm run test:http`.
