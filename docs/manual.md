# Knipsrunde manual

This manual is also in the app under “Help”, with search, guided tours and printing.

- **Getting started**
  - [What Knipsrunde does](#ueberblick)
  - [All features at a glance](#funktionen)
  - [First setup](#einrichtung)
  - [Party checklist](#ablauf)
- **Explained step by step**
  - [Set up Knipsrunde](#tour-einrichtung)
  - [Plan your first party](#tour-planen)
  - [Invite guests](#tour-einladen)
  - [Manage pictures](#tour-bilder)
  - [Slideshow on the TV](#tour-fernseher)
  - [Timed challenges](#tour-challenges)
  - [Tablet as a photo booth](#tour-fotobox)
  - [Trip with diary](#tour-reise)
  - [After the party](#tour-danach)
  - [Get help](#tour-team)
- **Event**
  - [Plan an event](#planen)
  - [Invite guests](#einladen)
  - [Invitation card](#einladungskarte)
  - [Test the guest view](#vorschau)
  - [Join the party yourself](#selbst)
  - [Guest list](#gaesteliste)
  - [Event settings](#einstellungen)
- **Pictures and program**
  - [View and approve pictures](#bilder-freigeben)
  - [Filter for offensive pictures](#bilderfilter)
  - [Duplicate and blurry pictures](#doppelte)
  - [Age rating](#altersfreigabe)
  - [Slideshow on the TV](#slideshow)
  - [Challenges](#challenges)
  - [Photo booth](#fotobox)
  - [Photo printer](#drucker)
  - [Memory film and download](#film)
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
Guests scan a QR code, enter their name and take pictures. Everything ends up in one shared album on your own server, live on the TV if you like. Nobody needs an app from a store or an account.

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
| Feature | What it does |
|---|---|
| QR code and link | guests join without an app or account, with a code word if you like |
| Invitation cards | 27 layouts to send or print, from small QR cards to A3 |
| Shared gallery | photos and videos by time taken, with hearts, names and captions |
| Slideshow | new pictures on the TV right away, also on the guests’ phones |
| Challenges | photo tasks with points, optionally at a set time with a countdown |
| Photo booth | tablet with countdown, eight frames, seven filters and printing |
| Memory film | a finished film from all pictures |
| Photo book | draft in eight formats as PDF, plus all pictures in full size |
| Travel diary | pictures, places and notes day by day, with map and travel book |
| Protection | nudity filter, approval, age rating, deletion dates |
| Several admins | each one sees only their own event and joins as a guest with one tap |
| Sign-in | username and password, or passkey |
| Languages | guests in eight languages, admin area in German and English |

<a name="einrichtung"></a>
### First setup
1. Open `http://<server-ip>:8430/admin` on your home network and set a username and password. In Home Assistant, open Knipsrunde in the sidebar and you are signed in right away.
2. The assistant guides you through name, access, passkeys, protection and legal texts. You can skip any step.
3. Plan your first event.

You will find the assistant later under “Server”. The guided tours show you what comes next.

> Set the password before you make Knipsrunde reachable from the internet. The first password can’t be set from the internet.

<a name="ablauf"></a>
### Party checklist
**One week before**

- Plan the event and choose the occasion
- Decide on access: internet address or Wi-Fi only
- Design and send the invitation card

**The day before**

- Test with your own phone: open “Guest view” and scan the code
- Connect the TV and check the slideshow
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
### Slideshow on the TV
1. Open the address on the TV and enter the code shown there here. Or start the slideshow on a laptop or tablet and mirror the screen.
2. Control the TV from your phone: pause, skip pictures or show the ranking.
3. Set how long a picture stays and what is displayed. The TV picks it up right away.

<a name="tour-challenges"></a>
### Timed challenges
1. Challenges are small photo tasks with points. Create your own or use a ready-made template.
2. Here you get timed ideas to match the occasion. For example pictures of the buffet at 10 pm, with a countdown and bonus points.
3. When a challenge begins, the TV shows it large until the end, followed by the result. Set here for how long.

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
1. One tap turns all pictures into a film. Your guests only see it once you release it.
2. Pick the best pictures and view the photo book as a draft. You can have it printed wherever you like.
3. Finally, download all originals and keep them in a second place.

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

**A guest can’t get back in:** If someone cleared their browser data, they enter their old name and tap “Yes, that’s me”. You receive the request and confirm it. If in doubt, ask before you tap “Yes”.

<a name="einstellungen"></a>
### Event settings
- **Uploads:** automatic by date, always open or closed
- **Gallery open until:** after that guests see nothing, you still do
- **Downloads:** allow or forbid for guests
- **Storage limit** and **pictures per guest:** limit new pictures
- **Delete automatically on:** deletes the whole event with all originals on that day. Only the main administrator can set it, at the earliest seven days after the end. If you move the event to a later date, the deadline moves too.

## Pictures and program

<a name="bilder-freigeben"></a>
### View and approve pictures
In the gallery you can filter by flagged, blurry, waiting, favourites, 18+ and hidden. In the large view you can approve, hide, delete, print or send a picture to the TV.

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
An event can be rated 12, 16 or 18. Guests confirm their age themselves, this is not a real check. Single pictures marked 18+ only appear for guests who confirmed 18, and never on the TV or in the film.

<a name="slideshow"></a>
### Slideshow on the TV
1. On the TV, or the device you mirror, open the Knipsrunde address with `/tv` at the end.
2. Enter the code shown there in the admin area under “Slideshow”.

Or start the slideshow on a Mac or iPad and mirror it with AirPlay. The remote control in the admin area lets you skip, pause or show the ranking. Guests can watch the same pictures on their phones.

**Challenges with a set time:** Under “Slideshow” you see the programme: what is running, what comes next and what is over. When a challenge is due, the TV switches over and stays with it until the countdown ends. It shows the task, the time left and the pictures coming in for it.

- **Announce in full screen before:** 15, 30 or 60 seconds before the start, if you like.
- **Show the result afterwards:** who took part in this challenge, with points and time. With equal points, whoever was faster comes first. The trophy in the list shows a result again.
- **Back to the slideshow:** ends the display early, the challenge keeps running.
- If you switch off “Full screen until the end”, only a small countdown runs over the pictures.

<a name="challenges"></a>
### Challenges
Small photo tasks with points, for example “Selfie with the host”. Use a template or write your own. Drafts are only visible to admins. As a flash challenge, a task runs against the clock and appears large on the TV.

**At a set time:** When editing, switch on “At a set time”, for example 10 pm “Photos of the buffet” or midnight “Congratulate the birthday person”.

- **Start:** The task begins by itself. Guests see the countdown in the app and it appears large on the TV. The app announces it ten minutes ahead, the TV five minutes ahead.
- **Extra points:** Added for everyone who snaps during the countdown. What counts is when the picture is shared.
- **Stays open afterwards:** After the countdown it still earns the normal points. Otherwise the task ends.
- **Secret until then:** Before that, guests only see “Surprise” and the time.
- **Ideas with a time:** Suggestions to match the occasion, with times you can adjust.

If you move a planned event, the schedule moves with it. The app does not send notifications to locked phones. A TV or a short announcement helps everyone notice.

<a name="fotobox"></a>
### Photo booth
A tablet becomes a photo booth with a countdown. Scan the QR code under “Photo booth” with the tablet, or open `/box` there and enter code and PIN. Leaving requires the PIN.

- The camera only works over an https address.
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

<a name="film"></a>
### Memory film and download
The film joins photos and videos in the right order. You choose the time per picture and whether to use favourites only. Guests only see it once you share it.

“Download photos” gives you everything as a ZIP or just a selection.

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

Tailscale’s free plan is for non-commercial use only. Turn on “Disable key expiry” once for the device “knipsrunde” there, otherwise the connection ends after about half a year.

**Internet down?** On your home network, add `?lokal=1` once, for example `http://<server-ip>:8430/admin?lokal=1`.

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
| | Main administrator | Event admin | Guest | TV and photo booth |
|---|---|---|---|---|
| View pictures | all | own event | approved | approved |
| Approve, delete pictures | yes | own event | delete own only | no |
| Change settings | yes | own event | no | no |
| Create, delete events | yes | no | no | no |
| Admins, printer, server | yes | no | no | no |

**Invite an admin:** Under “Guests”, “Admins” you create a link. It works once and for seven days. The person sets their own password. If you remove them, access ends immediately.

In Home Assistant, all Home Assistant admins are main administrators here. Users without admin rights don’t see the admin area.

<a name="schutz"></a>
### How the app protects your pictures
- Only signed-in guests, admins and connected TVs get pictures. Knowing a picture’s address is not enough.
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

**Passkey:** It needs the https address. The assistant shows a QR code for your phone. Your password manager decides where the passkey is stored: in Apple Passwords, Google, 1Password or Bitwarden it works on all your devices, with Windows Hello usually only on that PC.

“Passkey only over the internet” blocks the password from outside.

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
Docker: `docker compose pull && docker compose up -d`, or “Update” in your NAS’s Docker app. Home Assistant: tap “Update”. Back up your data first.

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
| “Folder not writable” | Adjust `PUID` and `PGID` in the compose file |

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

Components by others keep their own licenses. These include the picture filter NudeNet, FFmpeg, Leaflet, Tailscale, the fonts Inter and Anybody, place names from GeoNames and maps from OpenStreetMap. The full list with license texts is in the admin area under “Sign-in”, “Licenses”, and at your Knipsrunde address with `/ueber` at the end.

Trademarks belong to their owners. There is no connection to them.

## For guests

<a name="gast-start"></a>
### Join in
1. Scan the QR code on the invitation or open the link.
2. Enter your name and, if needed, the code word.
3. Take pictures in the app or choose some from your library.

**Page doesn’t open?** Ask for the party’s Wi-Fi and turn off mobile data for a moment.

<a name="gast-bilder"></a>
### Your pictures
Only take pictures of people who agree, and ask the parents of children. All guests see your pictures once approved, also on the TV. You can delete your own pictures in the large view at any time. If it says “Waiting for approval”, a person will look at it.

If you are in a picture and don’t want that, say so directly or ask the host or an admin to delete it.

<a name="gast-wieder"></a>
### Come back later
**Another language?** The app follows your device. You can choose a different one in the menu, when joining and at the top of the help.

On the same phone the link is enough. Add the page to your home screen from the menu, then it opens like an app and you stay signed in even if you clear your browser data. For another device there is a personal link in the menu. Don’t pass it on.
