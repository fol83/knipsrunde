# Knipsrunde manual

This manual is also in the app under “Help”, with search, guided tours and printing.

- **Getting started**
  - [What Knipsrunde does](#ueberblick)
  - [All features at a glance](#funktionen)
  - [New in version 3](#neu)
  - [First setup](#einrichtung)
  - [How a party works, in pictures](#rundgang)
  - [Party checklist](#ablauf)
- **Explained step by step**
  - [Set up Knipsrunde](#tour-einrichtung)
  - [Plan your first party](#tour-planen)
  - [Invite guests](#tour-einladen)
  - [Manage pictures](#tour-bilder)
  - [Slideshow on the big screen](#tour-fernseher)
  - [Timed challenges](#tour-challenges)
  - [Tablet as a photo booth](#tour-fotobox)
  - [Trip with diary](#tour-reise)
  - [After the party](#tour-danach)
  - [Get help](#tour-team)
- **Event**
  - [Plan an event](#planen)
  - [Invite guests](#einladen)
  - [Invitation card](#einladungskarte)
  - [Design your own cards, books and frames](#editor)
  - [Test the guest view](#vorschau)
  - [Join the party yourself](#selbst)
  - [Guest list](#gaesteliste)
  - [Notifications](#push)
  - [Event settings](#einstellungen)
  - [Start, pause and end](#laufzeit)
- **Pictures and program**
  - [View and approve pictures](#bilder-freigeben)
  - [Filter for offensive pictures](#bilderfilter)
  - [Duplicate and blurry pictures](#doppelte)
  - [Age rating](#altersfreigabe)
  - [Slideshow on the screen](#slideshow)
  - [Challenges](#challenges)
  - [Photo booth](#fotobox)
  - [Photo printer](#drucker)
  - [Which devices are suitable?](#hardware)
  - [Set up a Raspberry Pi 5](#raspi)
  - [Memory film and download](#film)
  - [The party report](#bericht)
  - [Order a printed photo book](#fotobuch)
  - [Trip with diary](#reise)
- **Access and network**
  - [Reachable from anywhere](#zugang)
  - [Wi-Fi, guest Wi-Fi, VLAN and firewall](#netzwerk)
- **Security**
  - [The ten security rules](#regeln)
  - [Who may do what?](#rollen)
  - [How the app protects your pictures](#schutz)
  - [Password, passkeys and devices](#anmeldung)
  - [If something happened](#notfall)
  - [Privacy and legal notice](#datenschutz)
- **Server and data**
  - [Devices and connections](#geraete)
  - [Where are the pictures?](#daten)
  - [Back up and restore](#sicherung)
  - [Update](#update)
  - [Troubleshooting](#probleme)
- **About this project**
  - [How it came about](#projekt)
  - [What you should know](#hinweise)
  - [Licenses](#lizenzen)
- **For guests**
  - [Join in](#gast-start)
  - [Your pictures](#gast-bilder)
  - [Come back later](#gast-wieder)

## Getting started

<a name="ueberblick"></a>
### What Knipsrunde does
Guests scan a QR code, enter their name and take pictures. Everything ends up in one shared album on your own server, live on the screen if you like. Nobody needs an app from a store or an account.

The admin area of an event has five sections:

| Section | What you find there |
|---|---|
| Overview | key numbers, next steps and all features |
| Guests | invite, invitation card, guest list, admins |
| Pictures | gallery with approval, memory film, photo book |
| Program | slideshow, challenges, photo booth |
| Settings | date, look, protection, storage |

Holidays have their own section, see “Trip with diary”.

The question mark at the top right helps you on every page: it shows you around in a short tour or opens the matching chapter of this manual.

<a name="funktionen"></a>
### All features at a glance
**For guests**

| Feature | What it does |
|---|---|
| Join in | QR code or link, no app or account, with a code word if you like |
| Snap and upload | photos and videos straight from the camera or from the library, with a caption |
| Snap with one hand | capture buttons on the left, in the centre or on the right to suit your thumb, set on each phone |
| Shared gallery | sorted by time taken, with hearts, names and a “Popular” filter |
| Ranking | points for pictures and challenges, a crown for the most pictures |
| Slideshow on the phone | the same pictures as on the big screen |
| Download | single pictures, a selection or everything as a ZIP, if you allow it |
| Notifications | push messages about challenges and the party, every guest decides |
| Data allowance | a hint on mobile data and a question before large uploads |
| Keep as an app | on the home screen of iPhone and Android |
| Come back later | recognised on the same phone, personal link for other devices |
| Languages | eight languages, following the device or chosen by hand |

**Invite and design**

| Feature | What it does |
|---|---|
| Occasions | 51 for parties and 10 for trips, with a matching look and tasks |
| Invitation cards | 27 layouts with suggested texts |
| Editor | design your own cards, photo books and photo booth frames |
| Send | share menu, WhatsApp, email, text message, Telegram |
| Print | from QR cards to A3, also double-sided, as table tents and stands |
| Wi-Fi code | connects phones without typing, on the back of the card |
| Photo notice | on the card and as a poster: pictures are being taken here |

**On the night**

| Feature | What it does |
|---|---|
| Slideshow | new pictures right away on a TV, projector or monitor, twelve transitions |
| Chromecast and AirPlay | the server sends straight to Chromecast, Google TV, Apple TV and AirPlay TVs, from any browser |
| Remote control | skip, pause, show the ranking, send a certain picture |
| Challenges | photo tasks with points, also as a flash challenge against the clock |
| Schedule | challenges at a set time with countdown, extra points and a result |
| Photo booth | tablet with countdown, eight frames or your own, seven filters |
| Photo printer | prints automatically or on request |

**Afterwards**

| Feature | What it does |
|---|---|
| Memory film | a finished film from all pictures or just the favourites |
| Report | timeline, angles, awards and comparison, also as PDF and tables |
| Photo book | automatic draft or your own design, as PDF, plus all pictures in full size |
| Travel diary | pictures, places and notes day by day, with map and travel book |
| Archive | originals neatly sorted by year and event on your server |

**Manage and protect**

| Feature | What it does |
|---|---|
| Join yourself | one tap and you are a guest too |
| Several admins | each one sees only their own event, make guests admins with a switch |
| Guest list | correct names and ages, remove guests, confirm requests |
| Connections | who is on Wi-Fi or on the move and how much data flows |
| Picture filter | detects nudity on your own server |
| Approval | if you like, a picture appears only after your okay |
| Duplicate and blurry pictures | are detected, similar ones are stacked |
| Age rating | for the whole party or single pictures |
| Limits and deadlines | storage, pictures per guest, end of the gallery, automatic deletion |
| Sign-in | username and password or passkey, list of all devices |
| Legal notice and privacy | created from a few questions |

**Server**

| Feature | What it does |
|---|---|
| Setup assistant | six short steps, each can be skipped |
| Access from outside | Tailscale built in or your own address, only open while an event needs it |
| Switches by itself | between Wi-Fi and internet address |
| Runs on | Docker, NAS, Home Assistant, Raspberry Pi 5, Mac and Windows with Docker Desktop |
| Raspberry Pi 5 | ready-made files for display, server or both |
| Log and diagnostics | find errors and slow spots, without names or pictures |
| Tours and help | show you right in the admin area where to find things |

<a name="neu"></a>
### New in version 3
**Design**

- **Editor:** your own invitation cards, reverse sides, QR cards, posters, photo books and photo booth frames. With texts, photos, shapes, 61 motifs, seven fonts, patterns and a QR code. Any template can be the starting point.
- **Transitions:** twelve for the slideshow and the memory film, plus “Random”.

**Screen**

- **AirPlay:** The slideshow goes straight to AirPlay TVs and Apple TV, your phone stays free.
- **Send directly (since 3.2):** The server controls Apple TV, AirPlay TVs, Chromecast and Google TV by itself, from any browser. Pairing by PIN, searching the home network, the remote control and carrying on after a restart are included.
- **Raspberry Pi 5:** as display, server or both, with ready-made files from the app.
- **The screen remembers its party** and carries on after a power cut without a new code.
- **Devices and connections (since 3.3):** all screens, photo booths and guests on one map, with speed, problems, disconnecting and assigning.
- **Running time (since 3.3):** start, pause, extend and end events and trips early.

**Guests**

- **Notifications:** push messages before and at the start of challenges, when the party begins, when the film is ready and before the gallery closes. Guests are asked when they first join.
- **Data allowance:** On mobile data the app says so and asks before uploads over 50 MB.
- **Switches by itself** between Wi-Fi and internet address, even if the internet fails.
- **Direct connection on the party’s Wi-Fi,** if you switch it on.

**Admin area**

- **Make guests admins** with a switch, no password needed.
- **Correct ages and names** in the guest list, for example for children and teenagers.
- **Connections:** who is connected how and how much data was transferred.
- **Log and diagnostics** to download, without names or pictures.

**Security**

- **Access only when needed:** From outside, Knipsrunde is only open while an event is coming up or running, and for 30 days afterwards.
- **Sign out of Tailscale,** at the tap of a button or by itself after the last event.
- **Admin access on the move** can be blocked.

**Speed**

- **Since 3.5** the app loads all its parts at once instead of one after another, and large galleries open instantly in the admin area.
- Loading the app takes only about an eighth of the data, and preview pictures are ready around nine times as fast.

**Help**

- Manual with screenshots, an illustrated walkthrough and the full list of features (since 3.0.1).

**Added shortly before**

| Version | New |
|---|---|
| 2.9 | Join as a guest yourself with one tap |
| 2.8 | guided tours, help in eight languages, username instead of email address, password strength, choose the language |
| 2.7 | challenges with a set time, extra points and result, frames and filters for the photo booth, photo book as PDF |
| 2.6 | “Trips” section, more invitation cards, sending by messenger, printing from A6 to A3, photo notice |
| 2.5 | setup assistant, legal notice and privacy text, passkey by QR code |

All changes are listed in the changelog on GitHub.

<a name="einrichtung"></a>
### First setup
1. Open `http://<server-ip>:8430/admin` on your home network and set a username and password. In Home Assistant, open Knipsrunde in the sidebar and you are signed in right away.
2. The assistant guides you through name, access, passkeys, protection and legal texts. You can skip any step.
3. Plan your first event.

You will find the assistant later under “Server”. The guided tours show you what comes next.

> Set the password before you make Knipsrunde reachable from the internet. The first password can’t be set from the internet.

<a name="rundgang"></a>
### How a party works, in pictures
Using Mia’s 30th birthday as an example. Names, address and pictures are made up.

**1. Set up.** When you first open the app on your home network, you choose a username and password. The assistant then guides you through the rest.

<p>
<a href="../public/hilfe/bilder/en/a-erststart.webp"><img src="../public/hilfe/bilder/en/a-erststart.webp" alt="Choose a username and password" title="Choose a username and password" width="400"></a>
<a href="../public/hilfe/bilder/en/a-assistent.webp"><img src="../public/hilfe/bilder/en/a-assistent.webp" alt="The assistant with its six steps" title="The assistant with its six steps" width="400"></a>
</p>

**2. Plan.** Name, day and length are enough. The app recognises the occasion from the name.

<p>
<a href="../public/hilfe/bilder/en/a-planen.webp"><img src="../public/hilfe/bilder/en/a-planen.webp" alt="Plan a new event" title="Plan a new event" width="400"></a>
<a href="../public/hilfe/bilder/en/a-uebersicht.webp"><img src="../public/hilfe/bilder/en/a-uebersicht.webp" alt="The overview shows what comes next" title="The overview shows what comes next" width="400"></a>
</p>

**3. Invite.** Send the link and a message, or design a card to send and print.

<p>
<a href="../public/hilfe/bilder/en/a-einladen.webp"><img src="../public/hilfe/bilder/en/a-einladen.webp" alt="QR code, link and code word" title="QR code, link and code word" width="400"></a>
<a href="../public/hilfe/bilder/en/a-karte.webp"><img src="../public/hilfe/bilder/en/a-karte.webp" alt="Cards to match the occasion" title="Cards to match the occasion" width="400"></a>
<a href="../public/hilfe/bilder/en/a-editor.webp"><img src="../public/hilfe/bilder/en/a-editor.webp" alt="Design the card yourself in the editor" title="Design the card yourself in the editor" width="400"></a>
</p>

**4. Guests join in.** Scan the code, enter the code word and a name, done. Then the app asks whether it may send notifications.

<p>
<a href="../public/hilfe/bilder/en/g-mitmachen.webp"><img src="../public/hilfe/bilder/en/g-mitmachen.webp" alt="Join with name and code word" title="Join with name and code word" width="230"></a>
<a href="../public/hilfe/bilder/en/g-push.webp"><img src="../public/hilfe/bilder/en/g-push.webp" alt="The question about notifications" title="The question about notifications" width="230"></a>
<a href="../public/hilfe/bilder/en/g-galerie.webp"><img src="../public/hilfe/bilder/en/g-galerie.webp" alt="The shared gallery" title="The shared gallery" width="230"></a>
</p>

**5. Snap and share.** The picture is already uploading while the guest writes a caption. Others only see it once it is shared.

<p>
<a href="../public/hilfe/bilder/en/g-teilen.webp"><img src="../public/hilfe/bilder/en/g-teilen.webp" alt="Add a caption and choose a challenge" title="Add a caption and choose a challenge" width="230"></a>
<a href="../public/hilfe/bilder/en/g-bild.webp"><img src="../public/hilfe/bilder/en/g-bild.webp" alt="A picture in large, with hearts" title="A picture in large, with hearts" width="230"></a>
<a href="../public/hilfe/bilder/en/g-challenges.webp"><img src="../public/hilfe/bilder/en/g-challenges.webp" alt="The challenges" title="The challenges" width="230"></a>
</p>

**6. Connect the screen.** Open the address with `/tv` there and enter the code under “Slideshow” in the admin area. New pictures appear by themselves.

<p>
<a href="../public/hilfe/bilder/en/tv-code.webp"><img src="../public/hilfe/bilder/en/tv-code.webp" alt="The screen shows its code" title="The screen shows its code" width="400"></a>
<a href="../public/hilfe/bilder/en/tv-slideshow.webp"><img src="../public/hilfe/bilder/en/tv-slideshow.webp" alt="The slideshow is running" title="The slideshow is running" width="400"></a>
<a href="../public/hilfe/bilder/en/a-slideshow.webp"><img src="../public/hilfe/bilder/en/a-slideshow.webp" alt="Remote control and schedule in the admin area" title="Remote control and schedule in the admin area" width="400"></a>
</p>

**7. Start challenges.** By hand or at the planned time. The countdown runs on the screen and on every phone.

<p>
<a href="../public/hilfe/bilder/en/tv-challenge.webp"><img src="../public/hilfe/bilder/en/tv-challenge.webp" alt="A challenge with countdown on the screen" title="A challenge with countdown on the screen" width="400"></a>
<a href="../public/hilfe/bilder/en/g-countdown.webp"><img src="../public/hilfe/bilder/en/g-countdown.webp" alt="The same countdown on the phone" title="The same countdown on the phone" width="230"></a>
<a href="../public/hilfe/bilder/en/a-challenges.webp"><img src="../public/hilfe/bilder/en/a-challenges.webp" alt="Schedule and tasks" title="Schedule and tasks" width="400"></a>
</p>

**8. Set up the photo booth.** Scan the QR code under “Photo booth” with the tablet and start.

<p>
<a href="../public/hilfe/bilder/en/box-live.webp"><img src="../public/hilfe/bilder/en/box-live.webp" alt="The photo booth with a frame" title="The photo booth with a frame" width="400"></a>
<a href="../public/hilfe/bilder/en/a-fotobox.webp"><img src="../public/hilfe/bilder/en/a-fotobox.webp" alt="Choose frames and filters" title="Choose frames and filters" width="400"></a>
</p>

**9. Keep an eye on things.** Approve or hide flagged pictures, mark favourites with the star.

<p>
<a href="../public/hilfe/bilder/en/a-galerie.webp"><img src="../public/hilfe/bilder/en/a-galerie.webp" alt="Gallery in the admin area" title="Gallery in the admin area" width="400"></a>
<a href="../public/hilfe/bilder/en/a-gaeste.webp"><img src="../public/hilfe/bilder/en/a-gaeste.webp" alt="Guest list with points and connections" title="Guest list with points and connections" width="400"></a>
</p>

**10. Afterwards.** Create the film, design the photo book, save everything as a ZIP. Guests get back to the pictures with the same link.

<p>
<a href="../public/hilfe/bilder/en/a-film.webp"><img src="../public/hilfe/bilder/en/a-film.webp" alt="Create the memory film" title="Create the memory film" width="400"></a>
<a href="../public/hilfe/bilder/en/a-fotobuch.webp"><img src="../public/hilfe/bilder/en/a-fotobuch.webp" alt="Choose pictures for the photo book" title="Choose pictures for the photo book" width="400"></a>
<a href="../public/hilfe/bilder/en/a-buch.webp"><img src="../public/hilfe/bilder/en/a-buch.webp" alt="The book in the editor" title="The book in the editor" width="400"></a>
</p>


<a name="ablauf"></a>
### Party checklist
**One week before**

- Plan the event and choose the occasion
- Decide on access: internet address or Wi-Fi only
- Design and send the invitation card

**The day before**

- Test with your own phone: open “Guest view” and scan the code
- Connect the screen and check the slideshow
- Print cards for the tables
- With a photo booth: sign in the tablet, print a test picture

**Afterwards**

- Approve or delete held-back pictures
- Create the memory film and share it with guests
- Download everything as a ZIP and back it up

## Explained step by step

<a name="tour-einrichtung"></a>
### Set up Knipsrunde
1. The assistant guides you through everything important. You can skip any step and do it later.
2. Here you make Knipsrunde reachable from anywhere. Without this step it only works on your Wi-Fi.
3. Choose a good password. The bar below it shows how easy it is to guess.
4. With a passkey you sign in with your face or fingerprint. Knipsrunde needs an internet address first.
5. All pictures are stored on your own server. Back up the data folder regularly, ideally to a second device.

<a name="tour-planen"></a>
### Plan your first party
1. This button creates a party. Name and date are enough, the app picks a matching look from the name.
2. The overview shows how many guests and pictures there are and what is waiting for your approval.
3. Are you joining the party too? This button makes you a guest, without a code or a second sign-in.
4. From here you reach all features. You don’t have to use any of them, taking pictures always works.
5. The question mark explains the page you are on at any time.

<a name="tour-einladen"></a>
### Invite guests
1. Your guests scan this QR code. They need neither an app nor an account.
2. This button opens a ready-made message with date and link for WhatsApp, email and others.
3. If the link ends up in a large group, set a code word. Then only people who know it get in.
4. Design the invitation card here. You can send or print it, also as a stand for the tables.
5. This is what your guests see. Try it once with your own phone before the party.

<a name="tour-bilder"></a>
### Manage pictures
1. All pictures arrive here. Tap one to approve, hide, delete or print it.
2. The filter holds back nude pictures. You can also have every picture wait for your okay first.
3. Here you see who has joined. If you remove someone, all of their pictures disappear too.
4. Limit the storage if needed, or have the party deleted automatically on a certain day.

<a name="tour-fernseher"></a>
### Slideshow on the big screen
1. Open the address on a TV, projector or monitor with a web browser and enter the code shown there here. Or start the slideshow on a laptop and connect it.
2. You find Chromecast, Apple TV and AirPlay TVs with “Search for screens”. Pair Apple TV and AirPlay once with a PIN, after that “Send” is enough.
3. Control the screen from your phone: pause, skip pictures or show the ranking.
4. Set how long a picture stays and what is displayed. The screen picks it up right away.

<a name="tour-challenges"></a>
### Timed challenges
1. Challenges are small photo tasks with points. Create your own or use a ready-made template.
2. Here you get timed ideas to match the occasion. For example pictures of the buffet at 10 pm, with a countdown and bonus points.
3. When a challenge begins, the screen shows it large until the end, followed by the result. Set here for how long.

<a name="tour-fotobox"></a>
### Tablet as a photo booth
1. Scan the code with the tablet. It becomes a photo booth that can only be closed with the PIN.
2. Choose which frames and filters your guests may use.
3. The camera only works over an https address. Take a test picture before the party and, if you print, make a test print.

<a name="tour-reise"></a>
### Trip with diary
1. Trips have their own section. Create one here and choose the first and last day.
2. Invite all travellers. Everyone adds pictures, places and notes day by day, and a map shows the route.
3. In the end you have a shared travel book that you can save as a PDF or print.

<a name="tour-danach"></a>
### After the party
1. The report shows how the party went: the peak, shared moments and awards to read out.
2. One tap turns all pictures into a film. Your guests only see it once you release it.
3. Pick the best pictures and view the photo book as a draft. You can have it printed wherever you like.
4. Finally, download all originals and keep them in a second place.

<a name="tour-team"></a>
### Get help
1. Invite someone here to help manage this party. The link works only once, and the person sets their own password.
2. Admins of a party see only that party. Server, printer and other parties remain yours.

## Event

<a name="planen"></a>
### Plan an event
Tap “Plan” and enter name, date and place. The app recognises the occasion from the name. There are 51 occasions for parties and 10 for trips. The occasion sets background, colour and matching tasks, and you can change all of it.

Guests can upload from 12 hours before the start and, by default, until 14 days after the end.

<a name="einladen"></a>
### Invite guests
Under “Guests”, “Invite” you find the QR code and link. “Send” opens a ready-made message with date, place and link. Change it if you like, then send it:

- **Share:** opens your phone’s share menu with all messengers. This needs an https address.
- **WhatsApp, email, SMS, Telegram:** opens that app with the message. On a computer, “Email” starts your mail program.
- **Copy:** the text or just the link, for any other app.

**Code word:** If you set a code word, new guests enter it once. It is not part of the link, so passing on the link does not automatically pass on access.

<a name="einladungskarte"></a>
### Invitation card
There are 19 layouts for parties and 8 for trips. Those that suit your theme come first, for example string lights for a summer party, a leaf wreath for a wedding, baubles for Christmas or fireworks for New Year’s Eve. “Occasion picture” shows the picture of your occasion. Under “Theme” you can choose a different one for the card. Every theme comes with suggested texts.

**Photo notice:** The bottom of the card says that photos and videos are taken. Anyone who doesn’t want to be in them should say so directly or ask an admin to delete pictures. You can change the text or turn it off. For trips it is off at first.

**Send:** On a phone, “Share card and text” sends the picture along with the message. The buttons for WhatsApp, email and Telegram only pass on text and link. Save the card and attach it there.

**Print:**

| Format | Use |
|---|---|
| A4 | notice |
| A5, two per sheet | stand |
| A5 double-sided | clear table stands |
| A6, four per sheet | postcards |
| A6 double-sided | small stands, flyers |
| A6 table tent | stands by itself, fold once |
| A5 folding stand | stands like an open book |
| QR cards, ten per sheet | for every seat |
| Photo notice | sign for the entrance |
| A3 | poster |

For two-sided formats you choose the back: instructions with a large QR code, or the same card again. The instructions can also carry a Wi-Fi code that connects phones without typing.

> In the print window, set margins to “None” and scale to 100 %. You can also save as PDF there, for example for a copy shop.

<a name="editor"></a>
### Design your own cards, books and frames
The editor is the same everywhere. You open it in three places:

- **Invitation card:** “Design your own” or “Edit in the editor”. Start from any template or from a blank sheet. You design front, back, QR card and notice separately, and all print formats use them.
- **Photo book:** “Design it yourself in the editor” takes over the draft with all its pages.
- **Photo booth:** “Design your own frame”, once in landscape and once in portrait. The light area is the camera picture.

**How it works:**

1. Tap an element. Dragging moves it, the corners change its size, the round handle turns it. Two fingers do both at once.
2. Add new things from the toolbar: text, photo, shape, motif and QR code.
3. Colours, fonts, shadow and layers are in the settings of the element. With nothing selected, “Page” sets the background.
4. Pink lines help you align things. “Undo” takes back up to 60 steps. Everything is saved automatically.

**Texts from the event** such as heading, date or code word change along until you overwrite them.

**Crop a photo:** Double-tap the photo, then move it inside its frame.

**Keyboard:** Arrows move, with Shift further. Del deletes, Ctrl Z undoes, Ctrl D duplicates.

> Print a QR code at least 2 cm wide and try it with your phone first.

<a name="vorschau"></a>
### Test the guest view
“Guest view” at the top right shows the app in a window, just as your guests see it. Next to it is a QR code for trying everything on your own phone. If you join, you appear as a guest. You can remove yourself in the guest list.

In Home Assistant the preview does not work in a window. Use the QR code or “Large window” there.

<a name="selbst"></a>
### Join the party yourself
You manage the party and want to take pictures too? Tap “Join in yourself” in the overview. You need neither the QR code nor the code word.

- **Already a guest?** Pick yourself from the list to keep your pictures and points.
- **After that, one tap** on “Open guest app” is enough on every device where you are signed in to the admin area. You are the same guest everywhere.
- **At the next party** the app already knows your name.
- **Back to the admin area:** use “Manage” in the guest app.

In Home Assistant, the guest app opens in its own window.

<a name="gaesteliste"></a>
### Guest list
It shows how many pictures and points everyone has. Most pictures wins the crown. If you remove a guest, all their pictures are permanently deleted too.

The pencil next to a name opens a guest’s settings:

- **Name:** correct a typo.
- **Age:** Set children and teenagers correctly if they claimed to be older. Your entry takes priority and the guest cannot change it. Pictures rated 18+ then stay hidden. If the event requires a higher age, the guest can no longer get in.
- **Make admin:** Only the main administrator can do this.

**Extra points:** Tap the trophy with the points in the guest list. There you award extra points or take some away, for example for the best costume. The guest sees points and reason on their phone, and the ranking changes right away. The history shows who awarded what, and every change can be undone. Event admins can do this too.

**A guest can’t get back in:** If someone cleared their browser data, they enter their old name and tap “Yes, that’s me”. You receive the request and confirm it. If in doubt, ask before you tap “Yes”.

**Connections:** Below the list a map shows how your guests are connected: directly on the home network or via the internet. A dot tells you whether the connection is good. Tap a guest to see response time, speed and device. The list next to it shows how much each guest has uploaded and downloaded. Only totals per guest are stored, no IP addresses.

<p>
<a href="../public/hilfe/bilder/en/a-gast.webp"><img src="../public/hilfe/bilder/en/a-gast.webp" alt="Name, age and admin rights of a guest" title="Name, age and admin rights of a guest" width="400"></a>
<a href="../public/hilfe/bilder/en/a-verbindungen.webp"><img src="../public/hilfe/bilder/en/a-verbindungen.webp" alt="Connections and data" title="Connections and data" width="400"></a>
</p>


<a name="push"></a>
### Notifications
Guests get a push notification when something is coming up. The app asks when they first join. They can change it or switch it off any time in the menu at the top right, also one by one:

- **Challenges:** when a task starts, and five minutes before. Secret tasks do not reveal their name.
- **About the party:** the day before, at the start, when you share the film and three days before the gallery closes.

**What it needs:** an https address and internet on the server. On iPhone the page must be on the home screen, Apple does not allow notifications before that. It does not work in the browsers inside WhatsApp and Instagram.

**Privacy:** Delivery goes through Apple, Google, Mozilla or Microsoft, depending on the browser. The content is encrypted and they cannot read it.

<p>
<a href="../public/hilfe/bilder/en/g-push.webp"><img src="../public/hilfe/bilder/en/g-push.webp" alt="The question when joining for the first time" title="The question when joining for the first time" width="230"></a>
<a href="../public/hilfe/bilder/en/g-menue.webp"><img src="../public/hilfe/bilder/en/g-menue.webp" alt="Change it at any time in the menu" title="Change it at any time in the menu" width="230"></a>
</p>


<a name="einstellungen"></a>
### Event settings
- **Uploads:** automatic by date, always open or closed
- **Gallery open until:** after that guests see nothing, you still do
- **Downloads:** allow or forbid for guests
- **Storage limit** and **pictures per guest:** limit new pictures
- **Delete automatically on:** deletes the whole event with all originals on that day. Only the main administrator can set it, at the earliest seven days after the end. If you move the event to a later date, the deadline moves too.

<p>
<a href="../public/hilfe/bilder/en/a-einstellungen.webp"><img src="../public/hilfe/bilder/en/a-einstellungen.webp" alt="Event settings" title="Event settings" width="400"></a>
</p>


<a name="laufzeit"></a>
### Start, pause and end
The overview shows below each event and trip how long it will still run. You find the same “Running time” card on its start page.

- **Start now:** sets the start to now and planned challenges move along. For a trip, today becomes the first day.
- **Pause:** for technical problems or a speech. Uploads and the photo booth pause and the slideshow shows “Short break”. Guests stay signed in, and phones upload anything already picked afterwards by themselves. Running countdowns get the time back.
- **Extend:** in fixed steps, for trips by whole days. If it is already over, the same button reopens it.
- **End early:** All pictures stay and late uploads continue as set. Running challenges end, planned ones become drafts.

## Pictures and program

<a name="bilder-freigeben"></a>
### View and approve pictures
In the gallery you can filter by flagged, blurry, waiting, favourites, 18+ and hidden. In the large view you can approve, hide, delete, print or send a picture to the screen.

With “Approve photos first” in the settings, nobody sees a new picture before you agree.

**Order:** The date taken from the file counts. If it is missing, for example in pictures from WhatsApp, the file date is used.

<a name="bilderfilter"></a>
### Filter for offensive pictures
Every new photo and video is checked on your server, no picture goes to the internet. If the filter detects nudity, the picture stays invisible everywhere until an admin approves it. If the check fails, new pictures are held back.

- **On:** detects nudity
- **Strict:** bare chests too, with more false alarms
- **Off:** no check

> No filter is perfect. It does not detect violence, gestures, text or symbols. To be sure, also turn on “Approve photos first”.

<a name="doppelte"></a>
### Duplicate and blurry pictures
The same picture exists only once, no matter who sends it. Similar shots are stacked in the gallery with the best on top. Slideshow and film only show that one. Blurry photos wait for your okay under “Blurry”.

<a name="altersfreigabe"></a>
### Age rating
An event can be rated 12, 16 or 18. Guests confirm their age themselves, this is not a real check. Single pictures marked 18+ only appear for guests who confirmed 18, and never on the screen or in the film.

If someone cheated, correct the age in the guest list.

<a name="slideshow"></a>
### Slideshow on the screen
1. On the screen, or the device you mirror, open the Knipsrunde address with `/tv` at the end.
2. Enter the code shown there in the admin area under “Slideshow”.

TV, projector or monitor makes no difference, all it takes is a current browser. The screen remembers its party and continues by itself after a power cut. `/tv?neu` makes it forget.

| You have | How it works |
|---|---|
| TV with a browser | open the address there |
| Chromecast, Google TV, Apple TV, AirPlay TV | search under “Slideshow” and tap “Send”, see below |
| Fire TV set | many support AirPlay, so search and send as above |
| Fire TV Stick | open the Silk browser and go to the address with `/tv`. The sticks support neither AirPlay nor Chromecast |
| Projector or monitor | connect a laptop or Raspberry Pi via HDMI |
| Mac or iPad | start the slideshow and mirror the screen |

**Send straight to Chromecast, Apple TV and AirPlay TVs:** The server turns the slideshow into a video and sends it there by itself. It doesn’t matter which device or browser you use, Chrome and Edge on Windows work too.

<p>
<a href="../public/hilfe/bilder/en/a-senden.webp"><img src="../public/hilfe/bilder/en/a-senden.webp" alt="Search for screens, pair and send" title="Search for screens, pair and send" width="400"></a>
</p>

1. Under “Slideshow”, tap “Search for screens”. If nothing is found, enter the TV’s IP address.
2. Pair Apple TV and AirPlay devices once: tap “Pair and send” and enter the PIN shown on the screen.
3. After that, “Send” is enough. The picture usually appears within a few seconds, the first time may take longer. “Stop” ends it again.

- **Remote control:** It works here too, just about 15 seconds later, because the TV loads ahead. Some TVs, for example with Fire TV, only play finished films. They get a new one every few minutes, with a short gap in between. New pictures appear there in the next film. The first start can take up to half a minute, because Knipsrunde first tries out what the TV can do.
- **After a restart** of the server, the transfer carries on by itself.
- **Not included** are the running countdown and the photo wall. Pictures change with a soft fade.
- **Several TVs at once** show the same slideshow. Sending directly works for two events at a time at most, in the browser there is no fixed limit.

**First come, first served:** If another event already uses a device, it says “In use by …”. It stays with the event that connected first. The main administrator can take it over after confirming.

**From Safari:** On iPhone, iPad and Mac you can also send without pairing. The link “Send via AirPlay from this device” is below the list. Device and TV must be on the same network.

**Transitions:** Under “Appearance” there are twelve transitions to choose from, from fading to folding open. “Random” picks a different one each time. The remote control in the admin area lets you skip, pause or show the ranking. Guests can watch the same pictures on their phones.

**Challenges with a set time:** Under “Slideshow” you see the programme: what is running, what comes next and what is over. When a challenge is due, the screen switches over and stays with it until the countdown ends. It shows the task, the time left and the pictures coming in for it.

- **Announce in full screen before:** 15, 30 or 60 seconds before the start, if you like.
- **Show the result afterwards:** who took part in this challenge, with points and time. With equal points, whoever was faster comes first. The trophy in the list shows a result again.
- **Back to the slideshow:** ends the display early, the challenge keeps running.
- If you switch off “Full screen until the end”, only a small countdown runs over the pictures.

<a name="challenges"></a>
### Challenges
Small photo tasks with points, for example “Selfie with the host”. Use a template or write your own. Drafts are only visible to admins. As a flash challenge, a task runs against the clock and appears large on the screen.

**At a set time:** When editing, switch on “At a set time”, for example 10 pm “Photos of the buffet” or midnight “Congratulate the birthday person”.

- **Start:** The task begins by itself. Guests see the countdown in the app and it appears large on the screen. The app announces it ten minutes ahead, the screen five minutes ahead.
- **Extra points:** Added for everyone who snaps during the countdown. What counts is when the picture is shared.
- **Stays open afterwards:** After the countdown it still earns the normal points. Otherwise the task ends.
- **Secret until then:** Before that, guests only see “Surprise” and the time.
- **Ideas with a time:** Suggestions to match the occasion, with times you can adjust.

If you move a planned event, the schedule moves with it. Guests who switched on notifications get a message five minutes before and at the start, even on a locked phone. A screen or a short announcement reaches everyone else.

<a name="fotobox"></a>
### Photo booth
A tablet becomes a photo booth with a countdown. Scan the QR code under “Photo booth” with the tablet, or open `/box` there and enter code and PIN. Leaving requires the PIN.

- On Android as well as iPhone and iPad, the browser only allows the camera over an https address. The admin area tells you if it is missing.
- It always starts with the front camera so you can see yourselves. Under “Taking photos” you can switch to the rear camera. Switching on the device lasts two minutes.
- A phone can be a guest and a photo booth at the same time, the sign-ins are separate.
- Opened as an app from the home screen, the photo booth should start on iPhone and iPad without a new PIN. Add it once it is already signed in.
- If the camera picture freezes after standby or a call, the photo booth restarts the camera by itself. Pending pictures are uploaded later.
- To keep people on the page: use Guided Access on iPad, pin the app on Android.
- “New PIN” signs out all tablets.

**Frames and filters:** In the admin area under “Photo booth” you tick what guests may choose. There are eight frames (party colour, instant photo, film strip, gold, confetti, hearts, snow and none) and seven filters (original, black and white, warm, cool, vivid, retro and sepia).

- **Fixed choice:** Leave only one ticked. Guests then don’t see a button for it.
- **Starts with:** sets the default. The booth returns to it after every picture.
- Guests see frame and filter in the preview and can still change them after the photo. Name and date of the party are on every frame.

Changes reach the tablet right away.

<a name="drucker"></a>
### Photo printer
The server prints by itself, without a driver. The printer needs AirPrint or IPP, must accept JPEG and be reachable on the same network. Enter its IP address under “Server”, check the connection and print a test page. If the paper runs out, the pictures wait.

<a name="hardware"></a>
### Which devices are suitable?
**Server:** A NAS with Docker, a mini PC or a Raspberry Pi 5 with 8 GB is enough for a family party. Three things matter more than computing power:

- **An SSD instead of a memory card or an old hard drive.** Many guests upload at the same time.
- **A network cable instead of Wi-Fi** for the server.
- **Space:** Allow about 4 MB per photo and 100 to 200 MB per minute of video. 50 GB of free space is a good margin for one evening.

**Wi-Fi:** This is usually the bottleneck at parties, not the server. An access point in the party room helps more than a faster computer. In a venue without Wi-Fi, guests upload over the mobile network, and then the upload speed of your internet connection at home matters.

**Screen:** Full HD is enough. For a projector, brightness and a dark spot matter more than resolution. Turn off power saving and screen savers.

**How many screens at once?** In a test, 50 simulated devices ran at the same time without a hitch. In practice the Wi-Fi is the limit: allow about 3 Mbit/s per TV the server sends to, briefly up to 8 for videos. Each AirPlay device also needs a little memory on the server. Over the internet, the upload speed of your connection counts.

**Photo booth:** a tablet of 10 inches or more with a good front camera, a stand, permanent power and a lamp next to the tablet.

> Do a dress rehearsal a week before with exactly the devices you want to use.

<a name="raspi"></a>
### Set up a Raspberry Pi 5
The Raspberry Pi becomes a display, a server or both. Under “Server”, “Raspberry Pi 5” you choose its job, enter your Wi-Fi and download the finished files.

1. Write the card with Raspberry Pi Imager: “Raspberry Pi 5”, then “Raspberry Pi OS (other)”, “Raspberry Pi OS Lite (64-bit)”. Skip the customisation.
2. Put the card back in. Copy `user-data` and `network-config` to the drive “bootfs” and replace the existing ones. For the server, add `knipsrunde.tar.gz`.
3. Insert the card, connect HDMI and power, and wait. It installs everything by itself and restarts once.

**Display:** The code for the slideshow then appears in full screen, without mouse or keyboard. It continues by itself after a crash or power cut.

**Server:** Then open `http://knipsrunde.local:8430` in the same network. For real parties use an SSD on the USB port instead of a memory card.

**If nothing appears:** Use the HDMI socket next to the power connector. Check the Wi-Fi name and password. If your network only uses 5 GHz on high channels, try a cable. During the first start the screen shows what is being installed.

<p>
<a href="../public/hilfe/bilder/en/a-raspi.webp"><img src="../public/hilfe/bilder/en/a-raspi.webp" alt="Choose the role and enter the Wi-Fi" title="Choose the role and enter the Wi-Fi" width="400"></a>
</p>


<a name="film"></a>
### Memory film and download
The film joins photos and videos in the right order. You choose the time per picture and whether to use favourites only. Guests only see it once you share it.

**Transitions:** Choose a fixed transition or “Random”. “None, hard cut” is ready fastest.

“Download photos” gives you everything as a ZIP or just a selection.

<a name="bericht"></a>
### The party report
Under “Photos”, “Report” you can see how your party or trip went. It writes itself and grows while the party is still on.

- **How it went:** photos over the evening, with the peak. Tap a bar to see its number.
- **Angles:** the same moment, captured by at least three guests within two minutes.
- **Awards:** to read out, such as “Night owl” or “Icebreaker”. If there is a tie, that award is left out.
- **Also included:** the most loved photos, challenges, the places of a trip, data transferred and a comparison with your latest parties.

“Print or save as PDF” opens the print window, where you can save the report as a PDF. Guests and photos are also available as tables for Excel.

> About individual guests, the report only shows what everyone sees in the gallery. Only admins of the event can open it. If you already have a privacy notice, create it again under “Server”. The suggested text now mentions the report.

<a name="fotobuch"></a>
### Order a printed photo book
Under “Pictures”, “Photo book” you choose your best pictures, see a draft and save it as a PDF. Where you print it is up to you.

1. **Choose pictures.** Favourites and pictures with hearts are suggested, spread well over time. Duplicates, blurry and held-back ones are left out. The selection is right below, tap a picture to add or remove it.
2. **View the draft.** Choose title, format and how many pictures go on a page. You can leaf through the whole book. “Draft as PDF” saves it for sharing ideas, as a guide, or for printing at home and at a copy shop.
3. **Get the pictures for printing.** You get a ZIP file with full-size JPEG photos, numbered in order, and a text file with captions, for trips also places and notes.
4. **Have it printed.** Unpack the ZIP, create a book in the same format with a provider and upload the “Photos” folder. Sort by file name and the order is right.

| Format | Size in cm |
|---|---|
| Square | 15 × 15, 21 × 21, 30 × 30 |
| Landscape | 19 × 15, 28 × 21, 38 × 29 |
| Portrait | 21 × 28, 28 × 36 |

**Compare before ordering:** format, maximum pages, paper, binding, delivery time and the price including shipping. Sizes differ by a few millimetres between providers.

**Finished PDF pages:** Some providers accept them. Check their requirements for size and page count first. Under “For the print shop” you can add 3 mm of bleed. Many want the cover as a separate file. Pictures in the PDF are at 200 dots per inch, which is enough for viewing and simple prints. For the best quality use the picture package.

**Why no “order now” button?** That keeps the choice yours, and you decide which pictures leave your server.

**Order safely:**

- Location and device data are removed from the photos in the package.
- Ask everyone who is shown prominently before you give away or sell books. For children, ask the parents.
- Only download software from the provider’s website or the app store.
- Delete your project at the provider once the book has arrived.

<a name="reise"></a>
### Trip with diary
You find holidays under “Trips”, separate from the events and with their own look. Tap “Plan” there and choose the first and last day. Everyone adds pictures, notes and places day by day. A map shows the route, and in the end you get a travel book you can save as a PDF. In the app of your fellow travellers, the trip comes first. There are special invitation cards such as boarding pass, route and luggage tag.

If you created a trip as an event by mistake, turn on “Run as a trip with a diary” in its settings.

> On a trip, everyone taking part can see where photos were taken. At other events guests see no locations.

<p>
<a href="../public/hilfe/bilder/en/a-reise.webp"><img src="../public/hilfe/bilder/en/a-reise.webp" alt="A trip in the admin area" title="A trip in the admin area" width="400"></a>
<a href="../public/hilfe/bilder/en/g-reise.webp"><img src="../public/hilfe/bilder/en/g-reise.webp" alt="The diary for your fellow travellers" title="The diary for your fellow travellers" width="230"></a>
</p>


## Access and network

<a name="zugang"></a>
### Reachable from anywhere
Without an internet address everything works only on your Wi-Fi. Under “Server” you choose the way out:

| Way | You need | Router changes |
|---|---|---|
| Tailscale, built in | free account | none |
| Cloudflare Tunnel | your own domain at Cloudflare | none |
| Synology NAS | free address from Synology | open port 443 |
| UGREEN, Raspberry Pi, mini PC | free DDNS name | open port 443 |
| Home Assistant | Cloudflared or Nginx Proxy Manager | depends |

Step-by-step instructions for each way are shown there. “Check now” tests address, encryption and target. “Test with your phone” shows whether it works over the mobile network.

**How long does Tailscale take?** Usually 5 to 15 minutes the first time. A clock shows every step: signing in, publishing the address, issuing the certificate, checking the connection. You get a message as soon as the certificate is there, and the card shows when it was issued and how long it is valid. If it does not work right away, you see when the next attempt starts.

Tailscale’s free plan is for non-commercial use only. Turn on “Disable key expiry” once for the device “knipsrunde” there, otherwise the connection ends after about half a year.

**When is access open?** Only while an event needs it: from its creation until 30 days after the end, or until the gallery closes. With nothing coming up, Knipsrunde closes by itself and opens again with the next event. You can adjust both times. Or choose a fixed date, “Always open” or “Close now”.

- **With Tailscale** the program then does not run at all. Address and QR codes stay valid.
- **With your own address** your tunnel keeps running, but Knipsrunde turns guests away.
- Past parties are closed from outside even while another one is running.
- **Admin area from outside too:** Switching this off is safer, it then only works in your own network.
- Everything always stays reachable in your home network.

**Automatic switching:** The phone takes whichever way works.

- When a guest leaves your Wi-Fi, the page continues via the internet address.
- If your internet fails, the home address keeps working without any action.
- **Connect directly on the party’s Wi-Fi** can be switched on under “Server”. Guests on the same Wi-Fi then tap “Connect” once, later their phone switches by itself. This is faster and needs no internet, but is unencrypted within your Wi-Fi. Leave it off for a guest Wi-Fi that is separated from the server.
- Anyone outside gets a note about their mobile data. The app asks before uploads over 50 MB.
- As an app on the home screen, the page always stays with the internet address.

**Getting rid of Tailscale:** “Sign out of Tailscale” ends access and deletes the registration in Knipsrunde. “Sign out of Tailscale afterwards” does this by itself once nothing is planned any more. In the device list at Tailscale the entry “knipsrunde” remains until you remove it there with the three dots and “Remove”. Knipsrunde reminds you.

**Internet down?** On your home network, add `?lokal=1` once, for example `http://<server-ip>:8430/admin?lokal=1`.

<p>
<a href="../public/hilfe/bilder/en/a-server.webp"><img src="../public/hilfe/bilder/en/a-server.webp" alt="The server page" title="The server page" width="400"></a>
<a href="../public/hilfe/bilder/en/a-zugang.webp"><img src="../public/hilfe/bilder/en/a-zugang.webp" alt="When access is open" title="When access is open" width="400"></a>
</p>


<a name="netzwerk"></a>
### Wi-Fi, guest Wi-Fi, VLAN and firewall
If you celebrate without an internet address, your guests must be on the same network as the server. Mobile data is not enough.

**Guest Wi-Fi:** It deliberately separates guests from your home network, including the server. There are three solutions:

1. **Set up an internet address.** The easiest and safest way. Guests stay on the guest Wi-Fi and your home network stays closed.
2. **An exception in the firewall.** For routers with VLANs and custom rules, for example UniFi, OPNsense or MikroTik.
3. **Put the server on the guest network.** Only with a separate small computer for Knipsrunde. A NAS with private data does not belong there.

**The rule for option 2:**

| Field | Value |
|---|---|
| Action | Allow |
| From | guest network (guest VLAN) |
| To | IP address of the server, only this one device |
| Protocol and port | TCP 8430 |
| Order | before the rule that blocks guests from the home network |
| Return direction | only replies to existing connections |

- Give the server a fixed IP address in the router.
- Use the IP address. Names like “nas.local” usually don’t work across networks.
- Keep guests isolated from each other. That does no harm if the server is connected by cable.
- If the photo printer is on a different network than the server, it needs its own rule: from the server to the printer, usually TCP 631.
- If a TV is on a different network from the server, allow both directions. From server to TV: TCP 8009 for Chromecast, all TCP ports for AirPlay, because AirPlay uses changing ports besides 7000. From TV to server: TCP 8430. Then enter its IP address by hand, the search only looks at its own network.
- Many simple routers, including the FRITZ!Box, have no such exception for their guest Wi-Fi. Use option 1 then.

**Test it before the party:** put a phone on the guest Wi-Fi, turn off mobile data, scan the QR code. Then check that other devices such as your NAS can’t be reached from there.

> Without https, the photo booth camera and passkeys don’t work on Wi-Fi. Taking and uploading pictures with a phone does.

## Security

<a name="regeln"></a>
### The ten security rules
1. **Never open port 8430 on your router.** Password and pictures would travel unencrypted. From outside only via https.
2. **Strong password or passkey.** The bar below the field should say at least “Good”. Use it nowhere else. Ideally a passkey on two devices.
3. **Set a code word** if the link ends up in large groups. Tell people separately from the link.
4. **Invite few admins** and remove them after the party.
5. **Don’t pass on device codes and personal links.** Whoever has them is signed in.
6. **Keep guests off your home network.** Guest Wi-Fi plus internet address, or only the one firewall rule from the network chapter.
7. **Install updates.** Read the change log and back up first.
8. **Back up the data folder,** ideally also to a second place.
9. **Clean up.** Limit the gallery and delete old events once the pictures are backed up.
10. **Tell your guests** that pictures are stored and shown. The photo notice on card and sign helps with that. Delete pictures of people who don’t want them.

<a name="rollen"></a>
### Who may do what?
| | Main administrator | Event admin | Guest | screen and photo booth |
|---|---|---|---|---|
| View pictures | all | own event | approved | approved |
| Approve, delete pictures | yes | own event | delete own only | no |
| Change settings | yes | own event | no | no |
| Create, delete events | yes | no | no | no |
| Admins, printer, server | yes | no | no | no |

**Make a guest an admin:** “Guests”, “Admins” lists everyone who has already joined. A switch grants or removes admin rights. “Manage” appears on the guest’s phone right away, no password needed. Children and teenagers cannot become admins, because admins also see held-back pictures.

**Invite an admin:** Under “Guests”, “Admins” you create a link. It works once and for seven days. The person sets their own password. If you remove them, access ends immediately.

In Home Assistant, all Home Assistant admins are main administrators here. Users without admin rights don’t see the admin area.

<p>
<a href="../public/hilfe/bilder/en/a-admins.webp"><img src="../public/hilfe/bilder/en/a-admins.webp" alt="Make guests admins with a switch" title="Make guests admins with a switch" width="400"></a>
</p>


<a name="schutz"></a>
### How the app protects your pictures
- Only signed-in guests, admins and connected screens get pictures. Knowing a picture’s address is not enough.
- Downloads and AirPlay use signed links. They are valid for two days at most, seven days for the photo booth QR code.
- Passwords are stored only as a check value, never in plain text. Wrong sign-ins are slowed down.
- Sensitive changes require a fresh confirmation with password or passkey.
- Pictures downloaded from the gallery contain no location. Only admins and whoever uploaded them get the originals with all details.
- The built-in access via Tailscale exposes only Knipsrunde, not your network.
- The app loads nothing from other services and sends no usage data. Exception: for trips the server fetches map images from OpenStreetMap.

<a name="anmeldung"></a>
### Password, passkeys and devices
Under “Sign-in” you change username, password and language, create passkeys and see all signed-in devices.

The bar below the password estimates how easy it is to guess. Knipsrunde rejects very weak passwords such as “Summer2026!”. Three or four unrelated words work well. The check runs on your device and your server, nothing is sent to anyone else. If you used to sign in with an email address, it still works as your username.

**Passkey:** It needs the https address. Under “Sign-in” you pair this device with one tap or show a QR code for your phone. This also works when you are signed in through Home Assistant. Your password manager decides where the passkey is stored: in Apple Passwords, Google, 1Password or Bitwarden it works on all your devices, with Windows Hello usually only on that PC.

“Passkey only over the internet” blocks the password from outside.

<p>
<a href="../public/hilfe/bilder/en/a-anmeldung.webp"><img src="../public/hilfe/bilder/en/a-anmeldung.webp" alt="Username, passkeys and devices" title="Username, passkeys and devices" width="400"></a>
</p>


<a name="notfall"></a>
### If something happened
**Phone or laptop lost:** Under “Sign-in”, sign out the device, delete its passkey and change the password. That signs out all other devices.

**Password forgotten:** In the data folder, create a text file called `neues-passwort.txt` that contains only the new password, at least 8 characters. Sign in with just this password. The file disappears by itself, the username is removed and all devices are signed out.

**Link in the wrong hands:** Set a code word. It applies to new guests. Remove anyone who doesn’t belong from the guest list.

**Unwanted picture:** Hide it in the large view and it is gone everywhere at once. Then delete it in your own time.

**Picture deleted by mistake:** Deleted pictures are gone for good. Get them from your backup.

<a name="datenschutz"></a>
### Privacy and legal notice
You run the app and are responsible for the pictures. Purely private parties are mostly exempt from the obligations. Clubs, companies and public events usually need a legal notice and a privacy notice. The assistant creates both from a few questions, in German and for Germany.

- Ask parents before sharing pictures of children.
- Delete pictures when someone asks you to.
- Set a deletion date.
- The photo notice on the card informs people. It does not replace consent if you publish pictures.

This is a help and not legal advice.

## Server and data

<a name="geraete"></a>
### Devices and connections
Under “Server” the main administrator sees all slideshows, photo booths and guests on one map, across all events. On the left is everything directly on the home network, on the right everything that comes in via Tailscale, Cloudflare or another internet address.

- **Assign:** A screen waiting with its code appears in blue. Compare the code and assign it with one tap.
- **Move and disconnect:** Tap a device and choose another event or “Disconnect”.
- **Which one is it?** shows a large message on the screen in question.
- **Problems:** Red and yellow marks point out slow connections, long response times, stuttering streams and overloaded devices. 
- **Server load:** Bars show how close the server is to its limits: processor, memory, storage, response, direct streams (two events at a time at most) and pictures in progress. Processor and memory cover the whole machine, including other programs on it.

Only browsers on Android reveal whether a device uses Wi-Fi or a cable. All others are listed under “Home network”.

<a name="daten"></a>
### Where are the pictures?
Everything is in the data folder (`data`, in Home Assistant `share/knipsrunde`). The originals are in the subfolder `archiv`, sorted by year and event. Copying is fine, renaming or moving is not, or the app won’t find them any more.

Anyone who may open the folder sees all pictures, including held-back ones. Don’t share it on your network.

<a name="sicherung"></a>
### Back up and restore
1. Stop the app briefly.
2. Copy the whole data folder.
3. Start the app again.

To restore, put the folder back in the same place. Once a day the app also saves its database in the subfolder `sicherung`. That does not replace a backup of the pictures.

<a name="update"></a>
### Update
Knipsrunde comes as one piece. All components such as the picture filter, video tools and Tailscale are built in and arrive with each new version. You cannot and need not update them one by one.

| You use | How to do it |
|---|---|
| Docker | `docker compose pull && docker compose up -d` in the folder with the compose file |
| NAS | load the new image in the Docker app and restart the project |
| Home Assistant | tap “Update” in the app, or switch on “Auto update” if you like |
| Raspberry Pi as a display | nothing, it always shows the server’s version |
| Raspberry Pi as a server | there is no button for this yet |

1. Read the changelog and back up the data folder.
2. Don’t update on the day of the party. The app is gone for a moment while it restarts.
3. Then check under “Server” that everything works. Pictures, guests and QR codes are kept.

> An older version may not be able to read newer data. The only way back is the backup you made before.

<a name="probleme"></a>
### Troubleshooting
| Problem | Solution |
|---|---|
| Guests can’t open the page | Are they on the right Wi-Fi? See network. Otherwise tap “Check now” under “Server” |
| Old QR code stopped working | After changing the address, print and send the cards again |
| Photo booth camera stays black | Use the https address and allow the camera in the browser |
| Video says “being prepared” | Videos are converted one by one, which takes time depending on the device |
| Storage full | Below 5 GB of free space the app accepts nothing more. Back up and delete old events |
| Printer doesn’t answer | Switched on, on the network, fixed IP address? Print a test page under “Server” |
| No notifications | Needs https and internet on the server. On an iPhone, first add the page to the home screen and open it there. Not in the browser of WhatsApp or Instagram |
| Can’t be reached from outside | No event is coming up or the gallery is closed. Change it under “Server” in the access settings |
| TV isn’t found | Switch it on, then enter its IP address by hand. The server must be on the same network or be allowed to reach the TV |
| Apple TV won’t pair | On the Apple TV, under “AirPlay and HomeKit”, allow access for everyone on the same network |
| TV is paired but shows nothing | “Stop” and “Send” once. If that doesn’t help, remove it from the list, search again and pair again. “Log and diagnostics” gives the reason |
| Remote control reacts late | About 15 seconds are normal when sending directly. In the screen’s own browser it is instant |
| Uploads are slow | It is faster on the party’s Wi-Fi. On the move, the upload speed of your home connection counts |
| “Folder not writable” | Adjust `PUID` and `PGID` in the compose file |

**Diagnostics:** “Server” has a section “Log and diagnostics”. It shows errors and slow requests since the last update, seven days at most, each with its version number. The display starts from zero with every new version, older messages remain in the diagnostics file. It offers a file to pass on. It contains no names, pictures or access details. The log is deleted after 14 days. If a message concerns a particular event or trip, it also appears there in the overview. The log itself only holds the event’s number. Only the main administrator sees this.

## About this project

<a name="projekt"></a>
### How it came about
**It is Christmas Eve, and I have an idea.** People take pictures at every party, and afterwards those pictures are scattered across everyone’s phones. A few end up shrunk in a group chat, the rest nowhere. What if every guest just scanned a QR code, started snapping, and the pictures appeared on the TV right away? No app store, no account and no third-party cloud, on your own server at home.

I did not write the code by hand. I wrote to an AI instead. This was my first prompt, polished and translated:

> “Can you build me a web app where guests can take photos and videos with their smartphones (iOS and Android), which are then brought together in the app? The admin can adjust a few things for a slideshow and stream it to the TV, for example via AirPlay. The admin can plan events, and guests can still access the pictures afterwards. It should also be possible to keep the guests busy with challenges.”

After that I tried things out and kept wishing for more. That is how challenges, the photo booth, the travel diary and much more were added. This is called vibe coding.

**The project on GitHub:** source code, new versions and the place to report bugs and ideas: https://github.com/fol83/knipsrunde

<a name="hinweise"></a>
### What you should know
- **Private hobby project:** There is no company behind it, no customer service and no promised updates.
- **Written by AI:** Most of the code, texts and translations were produced by an AI. The app is tested, but nobody independent has reviewed its security.
- **No warranty:** You use Knipsrunde at your own risk, unless the law says otherwise. Back up your pictures and try everything before the party.
- **Free of charge:** The app has no ads and reports nothing to the developer.

<a name="lizenzen"></a>
### Licenses
Knipsrunde is free software under the GNU AGPL-3.0. You may use, change and share it. If you offer a changed version over a network, you must give its users the source code.

Components by others keep their own licenses. These include the picture filter NudeNet, FFmpeg, Leaflet, Tailscale, the fonts Inter, Anybody, Fraunces, Oswald, Caveat, Great Vibes and Pacifico, place names from GeoNames and maps from OpenStreetMap. The full list with license texts is in the admin area under “Sign-in”, “Licenses”, and at your Knipsrunde address with `/ueber` at the end.

Trademarks belong to their owners. There is no connection to them.

## For guests

<a name="gast-start"></a>
### Join in
1. Scan the QR code on the invitation or open the link.
2. Enter your name and, if needed, the code word.
3. Take pictures in the app or choose some from your library.

**Only one hand free?** Tap the camera button and choose Left or Right under “Buttons for your thumb”. All capture buttons then move to that side, with “Centre” the camera button sits in the middle of the bar. You can also do this in the menu. It only applies to your phone, held upright.

**Notifications?** The first time, the app asks whether it may tell you about challenges and the party. You can change this at any time in the menu at the top right. On an iPhone it only works once the page is on the home screen.

**Page doesn’t open?** Ask for the party’s Wi-Fi and turn off mobile data for a moment.

<p>
<a href="../public/hilfe/bilder/en/g-mitmachen.webp"><img src="../public/hilfe/bilder/en/g-mitmachen.webp" alt="Enter your name and the code word" title="Enter your name and the code word" width="230"></a>
<a href="../public/hilfe/bilder/en/g-galerie.webp"><img src="../public/hilfe/bilder/en/g-galerie.webp" alt="The gallery, with the camera button at the bottom" title="The gallery, with the camera button at the bottom" width="230"></a>
<a href="../public/hilfe/bilder/en/g-daumen.webp"><img src="../public/hilfe/bilder/en/g-daumen.webp" alt="Capture buttons for the left thumb" title="Capture buttons for the left thumb" width="230"></a>
<a href="../public/hilfe/bilder/en/g-teilen.webp"><img src="../public/hilfe/bilder/en/g-teilen.webp" alt="Add a caption and share" title="Add a caption and share" width="230"></a>
</p>


<a name="gast-bilder"></a>
### Your pictures
Only take pictures of people who agree, and ask the parents of children. All guests see your pictures once approved, also on the screen. You can delete your own pictures in the large view at any time. If it says “Waiting for approval”, a person will look at it.

**Data allowance:** Without Wi-Fi the app shows a hint and asks before uploads over 50 MB. Large videos are best uploaded on Wi-Fi. You can still do that after the party, as long as the host keeps uploads open.

If you are in a picture and don’t want that, say so directly or ask the host or an admin to delete it.

<a name="gast-wieder"></a>
### Come back later
**Another language?** The app follows your device. You can choose a different one in the menu, when joining and at the top of the help.

On the same phone the link is enough. Add the page to your home screen from the menu, then it opens like an app and you stay signed in even if you clear your browser data. For another device there is a personal link in the menu. Don’t pass it on.
