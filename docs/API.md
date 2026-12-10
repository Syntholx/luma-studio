# Lokalne API katalogu

Express obsługuje katalog, konta i zamówienia. Vite przekazuje lokalne żądania do API na porcie 5180. Instrukcja uruchomienia znajduje się w [README](../README.md#run-locally).

## Kontrakt

- GET /api/products:200 application/json, tablica Sol/Aura/Luna.
- GET /api/products/{slug}:200 z produktem, brak:404 application/problem+json.
- Zapis katalogu nieobsługiwany:405. Bez paginacji, filtrowania serwerowego i totalCount.

Produkt: id:number, name:string, category:string, price:number,
description:string, slug:string, imageUrl:string, imageAlt:string, variants:tablica.
imageUrl to ścieżka od korzenia frontendu, np. /images/products/aura-bracelet.webp.
Pliki są w frontend/public/images/products, nie na hoście API. imageAlt opisuje
zdjęcie. Obrazy są wygenerowanymi przez AI ilustracjami fikcyjnych produktów.
Wspólny obraz awaryjny: /images/products/product-fallback.webp (pudełko na biżuterię).
Wersje WebP: 960×960, jakość82, przygotowane przez sharp-cli bez nowej zależności
projektu. Cztery pliki razem86342 bajty zamiast7307038 bajtów PNG (około98,8% mniej).
Oryginały PNG przechowywane są w assets/source-images/products, poza public.
Nie są kopiowane do buildu frontendu; pozostają źródłem do przyszłej kompresji.
Frontend ma osobno wdrożyć typy, walidację, render i obsługę błędu obrazu;
dodanie pól w API samo nie wyświetla zdjęć. Awaryjny alt powinien informować
o niedostępnym zdjęciu, nie opisywać zastępczego pudełka jako produktu.
Wariant: id:number, size:string, price:number, isAvailable:boolean.
JSON camelCase, ceny EUR jako liczby (decimal na serwerze), nie tekst waluty.
ID i dane odpowiadają frontend/products.ts. Slugi porównywane dokładnie.
Price produktu to bazowa cena katalogowa; cena wariantu dotyczy pozycji koszyka.
Przyszłe zamówienie wymaga niezależnej walidacji i wyceny na serwerze.

Aura ma id1, warianty204/S/89.50/dostępny,202/M/94.50/dostępny,
203/L/89.50/niedostępny. Endpoint przykładowy: /api/products/aura-bracelet.

## Testy

W katalogu `backend-express` uruchom `npm test`.
