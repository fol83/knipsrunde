# Na początek

## [ueberblick] Co robi Knipsrunde
Goście skanują kod QR, wpisują imię i robią zdjęcia. Wszystkie obrazy trafiają do wspólnego albumu na twoim własnym serwerze, a jeśli chcesz, także na żywo na ekran. Nikt nie potrzebuje aplikacji ani konta.

Panel zarządzania jest po niemiecku i angielsku. Przewodniki prowadzą cię po polsku.

## [einrichtung] Pierwsza konfiguracja
1. Otwórz `http://<IP-serwera>:8430/admin` w sieci domowej i ustaw nazwę użytkownika oraz hasło. W Home Assistant otwórz Knipsrunde na pasku bocznym, a zalogujesz się od razu.
2. Asystent przeprowadzi cię przez nazwę, dostęp, klucze passkey, ochronę i teksty prawne. Każdy krok można pominąć.
3. Zaplanuj pierwszą imprezę.

> Ustaw hasło, zanim udostępnisz Knipsrunde w internecie. Nigdy nie otwieraj portu 8430 na routerze.

## [ablauf] Przed imprezą i po niej
- **Tydzień wcześniej:** zaplanuj imprezę, ustal dostęp, wyślij zaproszenie.
- **Dzień wcześniej:** sprawdź wszystko własnym telefonem, połącz telewizor, wydrukuj karty.
- **Potem:** zatwierdź oczekujące zdjęcia, utwórz film, pobierz i zachowaj oryginały.

# O projekcie

## [projekt] Jak to się zaczęło
**Jest Wigilia, a ja mam pomysł.** Na każdej imprezie robi się zdjęcia, a potem leżą rozrzucone na wszystkich telefonach. A gdyby goście tylko skanowali kod QR, a zdjęcia od razu pojawiały się na telewizorze? Bez sklepu z aplikacjami, bez konta i bez cudzej chmury, na własnym serwerze w domu.

Kodu nie napisałem ręcznie. Napisałem do sztucznej inteligencji. To było moje pierwsze polecenie, poprawione i przetłumaczone:

> „Czy możesz zbudować mi aplikację internetową, w której goście robią smartfonem (iOS i Android) zdjęcia i filmy, a te są potem łączone w aplikacji? Administrator może ustawić pokaz slajdów i przesłać go na telewizor, na przykład przez AirPlay. Może planować wydarzenia, a goście mają dostęp do zdjęć także później. Powinno też być możliwe zajęcie gości wyzwaniami.”

Potem próbowałem i prosiłem o więcej. To się nazywa vibe coding.

**Projekt na GitHubie:** kod źródłowy, nowe wersje oraz miejsce na zgłaszanie błędów i pomysłów: https://github.com/fol83/knipsrunde

## [hinweise] Co warto wiedzieć
- **Projekt prywatny:** to hobby. Nie stoi za nim żadna firma, nie ma obsługi klienta ani obiecanych aktualizacji.
- **Napisane przez AI:** większość kodu, tekstów i tłumaczeń pochodzi od sztucznej inteligencji. Aplikacja jest testowana, ale nikt niezależny nie sprawdził jej bezpieczeństwa.
- **Bez gwarancji:** używasz jej na własną odpowiedzialność, chyba że prawo stanowi inaczej. Rób kopie zdjęć i wypróbuj wszystko przed imprezą.
- **Za darmo:** bez reklam, nic nie jest wysyłane do twórcy.

## [lizenzen] Licencje
Knipsrunde to wolne oprogramowanie na licencji GNU AGPL-3.0. Możesz jej używać, zmieniać ją i udostępniać. Jeśli oferujesz zmienioną wersję przez sieć, musisz dać jej użytkownikom kod źródłowy.

Elementy innych autorów zachowują własne licencje. Pełna lista jest pod adresem twojej Knipsrunde z `/ueber` na końcu.

# Dla gości

## [gast-start] Dołącz
1. Zeskanuj kod QR z zaproszenia lub otwórz link.
2. Wpisz imię i w razie potrzeby hasło z zaproszenia.
3. Rób zdjęcia w aplikacji albo wybierz je z galerii.

**Masz wolną tylko jedną rękę?** Dotknij przycisku aparatu i w „Przyciski pod kciuk” wybierz Lewo lub Prawo. Przy ustawieniu „Środek” przycisk aparatu jest pośrodku paska. Znajdziesz to też w menu. Dotyczy tylko twojego telefonu trzymanego pionowo.

**Powiadomienia?** Za pierwszym razem aplikacja pyta, czy może informować cię o wyzwaniach i imprezie. W menu możesz to w każdej chwili zmienić. Na iPhonie strona musi najpierw znaleźć się na ekranie głównym.

**Strona się nie otwiera?** Zapytaj o Wi-Fi imprezy i wyłącz na chwilę dane komórkowe.

![Dołączanie z imieniem i hasłem](bilder/en/g-mitmachen.webp)
![Wspólna galeria](bilder/en/g-galerie.webp)
![Przyciski pod lewy kciuk](bilder/en/g-daumen.webp)
![Dodaj podpis i udostępnij](bilder/en/g-teilen.webp)

## [gast-bilder] Twoje zdjęcia
Fotografuj tylko osoby, które się na to zgadzają, a w przypadku dzieci zapytaj rodziców. Po zatwierdzeniu twoje zdjęcia widzą wszyscy goście, także na ekranie. Własne zdjęcia możesz w każdej chwili usunąć w dużym widoku.

**Dane komórkowe:** bez Wi-Fi aplikacja cię ostrzega i pyta przed wysłaniem ponad 50 MB.

Jesteś na zdjęciu i nie chcesz tego? Powiedz to od razu albo poproś gospodarza o usunięcie.

## [gast-wieder] Wróć później
**Inny język?** Aplikacja używa języka urządzenia. Inny wybierzesz w menu, przy dołączaniu i u góry pomocy.

Na tym samym telefonie wystarczy link. Dodaj stronę z menu do ekranu głównego, a będzie otwierać się jak aplikacja. Dla innego urządzenia w menu jest twój osobisty link. Nie przekazuj go nikomu.
