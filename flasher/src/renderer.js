'use strict';

/* Osmium Flasher — renderer. No Node access here; everything goes through the
   `flasher` bridge exposed by preload.js.

   The app walks the whole install, not just the stick: prepare the USB stick,
   boot the mini PC from it, then run the on-device installer. Phases 2 and 3
   happen on the other machine, so they are instructions rather than actions --
   but leaving them out is what left people stranded halfway.

   Two choices up front: the channel (production, stable; development, the
   newest work) and the image -- the installer ISO, which puts Osmium Sound on
   the PC's internal disk, or the USB image, which runs it from the stick. The
   later screens follow the image: elements marked data-only="iso" or
   data-only="usb" show for that one alone. */

// ── strings ────────────────────────────────────────────────────────────────
const STRINGS = {
  en: {
    'step.stick': 'USB stick',
    'step.boot': 'Boot',
    'step.install': 'Install',
    'step.setup': 'Setup',

    'welcome.title': 'Osmium Sound on your player',
    'welcome.lead': 'This app prepares the USB stick for a mini PC, or the memory card for a Raspberry Pi. Nothing on this computer is touched.',
    'welcome.needTitle': 'What you need',
    'welcome.need1': 'An x86 mini PC to turn into the player.',
    'welcome.need2': 'A USB stick of at least 8 GB. Everything already on it will be erased. To run Osmium Sound from the stick, a fast USB 3 one is best.',
    'welcome.need3': 'This computer, connected to the internet — the image is about 1 GB.',
    'welcome.useLocal': 'Use an image already on this computer instead',
    'welcome.restore': 'Restore a USB stick to factory condition',
    'welcome.loading': 'Looking for the current image…',
    'welcome.localPicked': 'Local image — not signature-checked',
    'welcome.channelTitle': 'Which version?',
    'welcome.prod': 'Production',
    'welcome.prodDesc': 'Stable: the version recommended for everyone.',
    'welcome.dev': 'Development',
    'welcome.devDesc': 'Has the latest new features, but may be unstable.',
    'welcome.kindTitle': 'How will you use it?',
    'welcome.iso': 'Install on the PC\'s internal disk',
    'welcome.isoDesc': 'The stick is only for installing: Osmium Sound is copied onto the mini PC\'s internal disk, which is erased. Then the stick comes out.',
    'welcome.usb': 'Use it straight from the USB stick',
    'welcome.usbDesc': 'Osmium Sound starts and runs from the stick: the PC\'s internal disk is not touched. The stick stays plugged in.',
    'welcome.notYet': 'Not available yet for this choice.',
    'welcome.notYetShort': 'not out yet',

    'select.title': 'Choose the USB stick',
    'select.lead': 'Only removable drives are listed. Your system disk is never shown.',
    'select.empty': 'Insert a USB stick — it will appear here automatically.',
    'select.readonly': 'write-protected',
    'select.toosmall': 'too small for this image',

    'confirm.title': 'Last check before erasing',
    'confirm.warnTitle': 'Everything on this drive will be destroyed.',
    'confirm.warnBody': 'The image is written to the raw device, so existing partitions and files cannot be recovered afterwards.',
    'confirm.oversize': 'This drive is larger than 256 GB — unusual for a USB stick. I have checked it is not an external hard drive.',

    'work.downloading': 'Downloading the image',
    'work.checking': 'Checking the image',
    'work.unpacking': 'Unpacking the image',
    'work.leadUnpack': 'The image travels compressed: it is unpacked here, on this computer, before it is written. This takes a few minutes.',
    'work.preparing': 'Preparing the USB stick',
    'work.leadPrepare': 'Clearing the stick and getting hold of it. This can take up to a couple of minutes. Do not unplug it.',
    'work.flashing': 'Writing to the USB stick',
    'work.verifying': 'Verifying what was written',
    'work.starting': 'Waiting for permission…',
    'work.leadDownload': 'The image is about 1 GB. An interrupted download resumes where it stopped.',
    'work.leadElevate': 'Your system will ask for your password: writing to a raw device needs administrator rights.',
    'work.leadDirect': 'Getting ready. This drive can be written to without administrator rights, so nothing will be asked of you.',
    'work.leadFlash': 'Do not unplug the stick.',
    'work.formatting': 'Restoring the USB stick',
    'work.leadFormat': 'Writing a fresh partition table and an empty FAT32 volume. This takes a few seconds.',

    'boot.ready': 'The USB stick is ready.',
    'boot.title': 'Boot the mini PC from the stick',
    'boot.s1': 'Plug the stick into the mini PC and switch it on.',
    'boot.s3': 'Restart and tap the boot-menu key repeatedly — usually F11, F12, Esc or Del, depending on the motherboard.',
    'boot.s4': 'Pick the USB stick from the list, then choose <strong>Install Osmium Sound</strong> from the menu that appears.',
    'boot.s4Usb': 'Pick the USB stick from the list: Osmium Sound starts by itself.',
    'boot.keepTitle': 'Leave the stick plugged in',
    'boot.keep': 'From now on the stick is Osmium Sound\'s disk: the system, your settings and the updates all live on it. Take it out and the mini PC goes back to whatever it ran before.',
    'boot.tryTitle': 'Just want to try it?',
    'boot.try': 'Write the stick again choosing <strong>Use it straight from the USB stick</strong>: Osmium Sound then runs from the stick, without touching the mini PC\'s disk.',
    'boot.troubleTitle': 'The stick is not in the boot menu',
    'boot.trouble': 'Check that USB booting is enabled in the firmware setup, and try the other USB ports: rear ones are often more reliable than front ones. The image is signed for Secure Boot, so that is not the problem — but if nothing else works, a fussy firmware may still need Secure Boot turned off.',

    'install.title': 'Install on the mini PC',
    'install.s1': 'On the welcome screen, pick <strong>Choose disk</strong> and select the target disk from the list.',
    'install.s2': 'Read the warning, then confirm with <strong>Erase and install</strong>.',
    'install.s3': 'Progress is shown on screen. When it finishes, the mini PC restarts on its own.',
    'install.s4': 'Once it has restarted, unplug the USB stick.',
    'install.warnTitle': 'Choosing a disk erases it permanently.',
    'install.warn': 'Double-check you picked the right one before confirming, especially if the mini PC has more than one disk attached.',
    'install.phoneTitle': 'No keyboard or mouse on the mini PC?',
    'install.phone': 'A QR code sits in the top-right corner of the screen from the very first frame. Scan it and run the whole install from your phone — the mini PC\'s screen mirrors the progress either way.',

    'setup.title': 'Set up Osmium Sound',
    'setup.s1': 'On the first start the stick makes room for your data by itself. It takes a moment: do not switch the mini PC off.',
    'setup.s2': 'Then the guided setup appears: language, network, the player\'s name and the rest. Follow it on the screen, or from your phone by scanning the QR code.',
    'setup.s3': 'When it is done, Osmium Sound is ready to play.',
    'setup.laterTitle': 'Want it on the internal disk later?',
    'setup.later': 'Come back here and choose <strong>Install on the PC\'s internal disk</strong>.',
    'finishUsb.title': 'Osmium Sound is ready on the stick',
    'finishUsb.lead': 'If the mini PC does not start from the stick by itself, put USB first in the firmware\'s boot order, or use the boot-menu key every time.',
    'finishUsb.nextTitle': 'Updates arrive by themselves',
    'finishUsb.next': 'The interface, the operating system and the music server are updated over the air from the Settings screen, straight on the stick. Do not use the stick for anything else: it holds the system and your settings.',
    'finish.title': 'That is the whole install',
    'finish.lead': 'The mini PC restarts into Osmium Sound on its own. Give it a moment on first boot while it sets itself up.',
    'finish.nextTitle': 'You will not need the stick again',
    'finish.next': 'Every later update — interface, operating system and music server — arrives automatically over the air from the Settings screen. The stick is only ever needed for a first install, so you can safely reuse it.',
    'finish.another': 'Write another USB stick',

    'restore.title': 'Restore this USB stick?',
    'restore.warnTitle': 'Everything on this drive will be erased.',
    'restore.warnBody': 'The stick is rebuilt as a single empty FAT32 partition covering its full capacity — the state it was in before an installer image was written to it. Nothing on it can be recovered afterwards.',
    'restored.title': 'The USB stick is back to normal',
    'restored.lead': 'It is now a single empty FAT32 volume spanning the whole stick, and your computer will show it as an ordinary removable drive again.',

    'error.title': 'It did not work',
    'error.support': 'If it keeps failing, write to support@osmiumsound.it with the detail above.',

    'btn.continue': 'Continue',
    'btn.back': 'Back',
    'btn.cancel': 'Cancel',
    'btn.write': 'Erase and write',
    'btn.close': 'Close',
    'btn.retry': 'Try again',
    'btn.restore': 'Erase and restore',

    'err.ENET': 'The download could not be completed. Check the connection and try again.',
    'err.EHTTP': 'The server did not return the image.',
    'err.EMANIFEST': 'The list of available images could not be read.',
    'err.ENOSIG': 'This image is not signed, so it was refused.',
    'err.EBADSIG': 'The image signature is not valid — it was refused.',
    'err.EBADSUM': 'The downloaded image was corrupt and has been discarded. Try again.',
    'err.ENAMEMISMATCH': 'The signature belongs to a different image — it was refused.',
    'err.ECANCELLED': 'Cancelled.',
    'err.EDENIED': 'Permission was refused, so nothing was written.',
    'err.EGONE': 'The USB stick was disconnected.',
    'err.ESYSTEM': 'That drive looks like a system disk, so it was refused.',
    'err.EREADONLY': 'The USB stick is write-protected.',
    'err.ETOOSMALL': 'The USB stick is too small for this image.',
    'err.EWRITE': 'Writing failed. Try a different USB stick or a different port.',
    'err.EPERM_MACOS': 'macOS refused access to the drive. Its raw disk devices are guarded by a permission that applies even to administrators, and it is granted by code signature — which this app, being unsigned, does not have a stable one of. Open System Settings → Privacy & Security → Full Disk Access, add Osmium Flasher, and try again. If that does not help, write the stick with balenaEtcher instead: it is notarized, so macOS grants it what it needs.',
    'err.ECRASH': 'The writer stopped unexpectedly.',
    'err.EELEVATE': 'The elevated step failed without reporting a reason.',
    'err.EOPEN': 'The drive could not be opened for writing. Another program is holding it: close disk tools, backup programs and any other copy of this app, then unplug the drive, plug it back in and try again. If that does not help, restart the computer.',
    'err.EFORMAT': 'The stick could not be reformatted.',
    'err.ENOSIZE': 'The drive did not report its size, so it cannot be reformatted.',
    'err.EUNEXPECTED': 'Something went wrong that was not anticipated.',
    'err.ENOTYET': 'This version is not available yet.',
    'err.EIMAGE': 'The image could not be unpacked: it may be damaged. Try again.',
    'err.ENOSPACE': 'This computer does not have enough free space: unpacking the image needs about 5 GB.',
    'error.report': 'Report file:',

    // Raspberry Pi. A key ending in .rpi replaces the plain one for that image.
    'step.stick.rpi': 'Card',
    'welcome.rpi': 'Raspberry Pi 4 or 5',
    'welcome.rpiNoneTitle': 'No public version for Raspberry Pi at the moment',
    'welcome.rpiNone': 'If you already have an Osmium Sound image for Raspberry Pi, choose it here: you can still set the display and the Wi-Fi before writing it. If the file ends in <strong>.img.xz</strong>, extract it first and choose the <strong>.img</strong>.',
    'welcome.rpiPick': 'Choose an image…',
    'welcome.rpiDesc': 'Osmium Sound runs on the Raspberry Pi from its memory card. You can choose the display and the Wi-Fi here, before the first start.',
    'welcome.need1.rpi': 'A Raspberry Pi 4 or 5.',
    'welcome.need2.rpi': 'A memory card of at least 8 GB, and a way to plug it into this computer. Everything already on it will be erased.',
    'prep.title': 'Prepare the Raspberry Pi',
    'prep.lead': 'These choices are written on the card, so they already work the first time it starts. You can change them later in the Settings.',
    'prep.displayTitle': 'Display',
    'prep.display': 'Connected display',
    'prep.displayAuto': 'HDMI, official Raspberry Pi display, or none',
    'prep.displayPort': '<strong>Raspberry Pi 5:</strong> connect the display to the port marked CAM/DISP 1. On port 0 the models in this list stay black. On a Compute Module use DSI1.',
    'prep.displayHint': 'With a display on the DSI ribbon cable, pick its exact model: otherwise the screen stays black.',
    'prep.wifiTitle': 'Wi-Fi',
    'prep.ssid': 'Network name',
    'prep.password': 'Password',
    'prep.show': 'Show the password',
    'prep.wifiHint': 'Optional: leave it empty if you use a network cable. Upper and lower case matter. For an open network leave the password empty. Networks that accept only WPA3 cannot be set here.',
    'prep.summary': 'On the first start',
    'prep.noWifi': 'Not set',
    'prep.openWifi': 'open network',
    'select.title.rpi': 'Choose the memory card',
    'select.empty.rpi': 'Insert the memory card — it will appear here automatically.',
    'confirm.oversize.rpi': 'This drive is larger than 256 GB — unusual for a memory card. I have checked it is not an external hard drive.',
    'work.preparing.rpi': 'Preparing the memory card',
    'work.leadPrepare.rpi': 'Clearing the card and getting hold of it. This can take up to a couple of minutes. Do not remove it.',
    'work.flashing.rpi': 'Writing to the memory card',
    'work.leadFlash.rpi': 'Do not remove the card.',
    'boot.ready.rpi': 'The memory card is ready.',
    'boot.title.rpi': 'Start the Raspberry Pi',
    'boot.s1.rpi': 'With the Raspberry Pi switched off, put the card in it.',
    'boot.rpi2': 'Connect the display (on a Raspberry Pi 5, to port CAM/DISP 1) and the audio device. Plug in the network cable if you did not set up the Wi-Fi.',
    'boot.rpi3': 'Connect the power: Osmium Sound starts by itself.',
    'boot.troubleTitle.rpi': 'The screen stays black',
    'boot.trouble.rpi': 'Wait a couple of minutes: the first start takes longer. If it is still black, check the ribbon cable, the port (CAM/DISP 1 on a Raspberry Pi 5) and the display model, then write the card again with the right one.',
    'setupRpi.s1': 'On the first start the card makes room for your data by itself. It takes a moment: do not switch the Raspberry Pi off.',
    'setupRpi.s2': "Then the guided setup appears: language, network, the player's name and the rest. Follow it on the touchscreen, or from a phone or computer on the same network at the address shown on the screen.",
    'setupRpi.wrongTitle': 'Wrong Wi-Fi password?',
    'setupRpi.wrong': 'Correct it in the network step of the guided setup. If the display does not work either, write the card again.',
    'finishRpi.title': 'Osmium Sound is ready on the Raspberry Pi',
    'finishRpi.lead': 'Leave the card in: it holds the system and your settings.',
    'finishRpi.next': 'The interface, the operating system and the music server are updated over the air from the Settings screen. The display you chose here is kept.',
    'finish.another.rpi': 'Write another memory card',
    'err.EGONE.rpi': 'The memory card was disconnected.',
    'err.EREADONLY.rpi': 'The memory card is write-protected.',
    'err.ETOOSMALL.rpi': 'The memory card is too small for this image.',
    'err.EWRITE.rpi': 'Writing failed. Try a different card or a different reader.',
    'err.ESSID': 'The network name must be 1 to 32 characters long, without accented letters or symbols such as emoji.',
    'err.EWIFIPASS': 'The Wi-Fi password must be 8 to 63 characters long, without accented letters.',
    'err.ESETUP': 'The display and Wi-Fi choices could not be prepared.',
    'err.ENOTRPI': 'This file is not a Raspberry Pi image that can be set up from here: it may be for a mini PC, or too old.',
    'err.ENOSETUP': 'This image is too old to take the display and the Wi-Fi from here. Use a newer one.',
    'err.ENOPANEL': 'This image does not support the chosen display. Pick another model or a newer image.',
  },

  it: {
    'step.stick': 'Chiavetta',
    'step.boot': 'Avvio',
    'step.install': 'Installazione',
    'step.setup': 'Configurazione',

    'welcome.title': 'Osmium Sound sul tuo lettore',
    'welcome.lead': 'Questa app prepara la chiavetta USB per un mini PC, oppure la scheda di memoria per un Raspberry Pi. Su questo computer non viene toccato nulla.',
    'welcome.needTitle': 'Cosa serve',
    'welcome.need1': 'Un mini PC x86 da trasformare nel lettore.',
    'welcome.need2': 'Una chiavetta USB da almeno 8 GB. Tutto quello che contiene verrà cancellato. Per usare Osmium Sound dalla chiavetta è meglio una veloce, USB 3.',
    'welcome.need3': "Questo computer, connesso a internet — l'immagine pesa circa 1 GB.",
    'welcome.useLocal': "Usa invece un'immagine già presente su questo computer",
    'welcome.restore': 'Riporta una chiavetta alle condizioni di fabbrica',
    'welcome.loading': "Ricerca dell'immagine corrente…",
    'welcome.localPicked': 'Immagine locale — firma non verificata',
    'welcome.channelTitle': 'Quale versione?',
    'welcome.prod': 'Produzione',
    'welcome.prodDesc': 'Stabile: la versione consigliata per tutti.',
    'welcome.dev': 'Sviluppo',
    'welcome.devDesc': 'Contiene le ultime novità, ma può essere instabile.',
    'welcome.kindTitle': 'Come vuoi usarlo?',
    'welcome.iso': 'Installa sul disco interno del PC',
    'welcome.isoDesc': 'La chiavetta serve solo per installare: Osmium Sound viene copiato sul disco interno del mini PC, che viene cancellato. Poi la chiavetta si toglie.',
    'welcome.usb': 'Usa direttamente dalla chiavetta USB',
    'welcome.usbDesc': 'Osmium Sound parte e funziona dalla chiavetta: il disco interno del PC non viene toccato. La chiavetta resta sempre collegata.',
    'welcome.notYet': 'Non ancora disponibile per questa scelta.',
    'welcome.notYetShort': 'non ancora uscita',

    'select.title': 'Scegli la chiavetta USB',
    'select.lead': 'Sono elencate solo le unità rimovibili. Il disco di sistema non compare mai.',
    'select.empty': 'Inserisci una chiavetta USB — comparirà qui automaticamente.',
    'select.readonly': 'protetta da scrittura',
    'select.toosmall': "troppo piccola per quest'immagine",

    'confirm.title': 'Ultimo controllo prima di cancellare',
    'confirm.warnTitle': "Tutto il contenuto di questa unità verrà distrutto.",
    'confirm.warnBody': "L'immagine viene scritta direttamente sul dispositivo: le partizioni e i file esistenti non saranno più recuperabili.",
    'confirm.oversize': 'Questa unità supera i 256 GB — insolito per una chiavetta. Ho verificato che non è un disco esterno.',

    'work.downloading': "Download dell'immagine",
    'work.checking': "Controllo dell'immagine",
    'work.unpacking': "Decompressione dell'immagine",
    'work.leadUnpack': "L'immagine viaggia compressa: viene decompressa qui, su questo computer, prima di essere scritta. Ci vuole qualche minuto.",
    'work.preparing': 'Preparazione della chiavetta',
    'work.leadPrepare': 'La chiavetta viene svuotata e riservata alla scrittura. Può richiedere fino a un paio di minuti. Non scollegarla.',
    'work.flashing': 'Scrittura sulla chiavetta',
    'work.verifying': 'Verifica di quanto scritto',
    'work.starting': "In attesa dell'autorizzazione…",
    'work.leadDownload': "L'immagine pesa circa 1 GB. Un download interrotto riprende da dove si era fermato.",
    'work.leadElevate': 'Il sistema chiederà la password: scrivere direttamente su un dispositivo richiede i permessi di amministratore.',
    'work.leadDirect': "Preparazione in corso. Questa unità è scrivibile senza permessi di amministratore, quindi non ti verrà chiesto nulla.",
    'work.leadFlash': 'Non scollegare la chiavetta.',
    'work.formatting': 'Ripristino della chiavetta',
    'work.leadFormat': 'Scrittura di una nuova tabella delle partizioni e di un volume FAT32 vuoto. Richiede pochi secondi.',

    'boot.ready': 'La chiavetta è pronta.',
    'boot.title': 'Avvia il mini PC dalla chiavetta',
    'boot.s1': 'Collega la chiavetta al mini PC e accendilo.',
    'boot.s3': 'Riavvia e premi ripetutamente il tasto del menu di avvio — di solito F11, F12, Esc o Canc, a seconda della scheda madre.',
    'boot.s4': "Scegli la chiavetta dall'elenco, poi seleziona <strong>Install Osmium Sound</strong> dal menu che compare.",
    'boot.s4Usb': "Scegli la chiavetta dall'elenco: Osmium Sound parte da solo.",
    'boot.keepTitle': 'Lascia la chiavetta collegata',
    'boot.keep': 'Da ora la chiavetta è il disco di Osmium Sound: sistema, impostazioni e aggiornamenti stanno lì. Se la togli, il mini PC torna al sistema che aveva prima.',
    'boot.tryTitle': 'Vuoi solo provarlo?',
    'boot.try': 'Riscrivi la chiavetta scegliendo <strong>Usa direttamente dalla chiavetta USB</strong>: Osmium Sound gira dalla chiavetta, senza toccare il disco del mini PC.',
    'boot.troubleTitle': "La chiavetta non compare nel menu di avvio",
    'boot.trouble': "Verifica che l'avvio da USB sia abilitato nel setup del firmware e prova le altre porte USB — quelle posteriori sono spesso più affidabili di quelle frontali. L'immagine è firmata per il Secure Boot, quindi non è quello il problema — ma se non si sblocca in altro modo, un firmware schizzinoso potrebbe volerlo comunque disattivato.",

    'install.title': 'Installa sul mini PC',
    'install.s1': 'Nella schermata di benvenuto scegli <strong>Choose disk</strong> e seleziona il disco di destinazione dall\'elenco.',
    'install.s2': 'Leggi l\'avviso, poi conferma con <strong>Erase and install</strong>.',
    'install.s3': "L'avanzamento è mostrato a schermo. Al termine il mini PC si riavvia da solo.",
    'install.s4': 'Quando si è riavviato, scollega la chiavetta USB.',
    'install.warnTitle': 'La scelta del disco lo cancella in modo permanente.',
    'install.warn': 'Verifica di aver scelto quello giusto prima di confermare, soprattutto se il mini PC ha più di un disco collegato.',
    'install.phoneTitle': 'Niente tastiera o mouse sul mini PC?',
    'install.phone': "Un QR code compare nell'angolo in alto a destra dello schermo fin dal primo istante. Scansionalo e guida tutta l'installazione dal telefono — lo schermo del mini PC mostra comunque l'avanzamento.",

    'setup.title': 'Configura Osmium Sound',
    'setup.s1': 'Al primo avvio la chiavetta prepara da sola lo spazio per i tuoi dati. Ci vuole un momento: non spegnere il mini PC.',
    'setup.s2': 'Poi compare la configurazione guidata: lingua, rete, nome del lettore e il resto. Puoi seguirla sullo schermo oppure dal telefono, inquadrando il QR code.',
    'setup.s3': 'Alla fine Osmium Sound è pronto a suonare.',
    'setup.laterTitle': 'Più avanti lo vuoi sul disco interno?',
    'setup.later': 'Torna qui e scegli <strong>Installa sul disco interno del PC</strong>.',
    'finishUsb.title': 'Osmium Sound è pronto sulla chiavetta',
    'finishUsb.lead': "Se il mini PC non parte da solo dalla chiavetta, metti l'USB al primo posto nell'ordine di avvio del firmware, oppure usa ogni volta il tasto del menu di avvio.",
    'finishUsb.nextTitle': 'Gli aggiornamenti arrivano da soli',
    'finishUsb.next': 'Interfaccia, sistema operativo e server musicale si aggiornano via OTA dalla schermata Impostazioni, direttamente sulla chiavetta. Non usarla per altro: contiene il sistema e le tue impostazioni.',
    'finish.title': "L'installazione finisce qui",
    'finish.lead': 'Il mini PC si riavvia da solo su Osmium Sound. Al primo avvio lascialo lavorare qualche istante mentre si configura.',
    'finish.nextTitle': 'La chiavetta non ti servirà più',
    'finish.next': 'Tutti gli aggiornamenti successivi — interfaccia, sistema operativo e server musicale — arrivano automaticamente via OTA dalla schermata Impostazioni. La chiavetta serve solo per la prima installazione, quindi puoi tranquillamente riutilizzarla.',
    'finish.another': "Scrivi un'altra chiavetta",

    'restore.title': 'Ripristinare questa chiavetta?',
    'restore.warnTitle': "Tutto il contenuto di questa unità verrà cancellato.",
    'restore.warnBody': "La chiavetta viene ricostruita come una singola partizione FAT32 vuota che copre tutta la capacità — lo stato in cui si trovava prima che ci fosse scritta un'immagine di installazione. Nulla sarà più recuperabile.",
    'restored.title': 'La chiavetta è tornata normale',
    'restored.lead': 'Ora è un unico volume FAT32 vuoto esteso a tutta la chiavetta, e il computer tornerà a mostrarla come una comune unità rimovibile.',

    'error.title': 'Non ha funzionato',
    'error.support': 'Se continua a fallire, scrivi a support@osmiumsound.it allegando il dettaglio qui sopra.',

    'btn.continue': 'Continua',
    'btn.back': 'Indietro',
    'btn.cancel': 'Annulla',
    'btn.write': 'Cancella e scrivi',
    'btn.close': 'Chiudi',
    'btn.retry': 'Riprova',
    'btn.restore': 'Cancella e ripristina',

    'err.ENET': 'Il download non è stato completato. Controlla la connessione e riprova.',
    'err.EHTTP': "Il server non ha restituito l'immagine.",
    'err.EMANIFEST': 'Non è stato possibile leggere la lista delle immagini disponibili.',
    'err.ENOSIG': "Quest'immagine non è firmata ed è stata rifiutata.",
    'err.EBADSIG': "La firma dell'immagine non è valida: rifiutata.",
    'err.EBADSUM': "L'immagine scaricata era corrotta ed è stata eliminata. Riprova.",
    'err.ENAMEMISMATCH': "La firma appartiene a un'altra immagine: rifiutata.",
    'err.ECANCELLED': 'Annullato.',
    'err.EDENIED': 'Autorizzazione negata: non è stato scritto nulla.',
    'err.EGONE': 'La chiavetta è stata scollegata.',
    'err.ESYSTEM': "Quell'unità sembra un disco di sistema ed è stata rifiutata.",
    'err.EREADONLY': 'La chiavetta è protetta da scrittura.',
    'err.ETOOSMALL': "La chiavetta è troppo piccola per quest'immagine.",
    'err.EWRITE': "Scrittura fallita. Prova con un'altra chiavetta o un'altra porta USB.",
    'err.EPERM_MACOS': "macOS ha negato l'accesso all'unità. I suoi dispositivi disco grezzi sono protetti da un permesso che vale anche per gli amministratori, e viene concesso in base alla firma del codice — che quest'app, non essendo firmata, non ha in forma stabile. Apri Impostazioni di Sistema → Privacy e sicurezza → Accesso completo al disco, aggiungi Osmium Flasher e riprova. Se non basta, scrivi la chiavetta con balenaEtcher: essendo notarizzato, macOS gli concede quello che serve.",
    'err.ECRASH': 'Il processo di scrittura si è interrotto in modo imprevisto.',
    'err.EELEVATE': "Il passaggio con privilegi è fallito senza indicarne il motivo.",
    'err.EOPEN': "Non è stato possibile aprire l'unità in scrittura. Un altro programma la tiene occupata: chiudi i programmi per dischi, quelli di backup ed eventuali altre copie di questa app, poi scollega l'unità, ricollegala e riprova. Se non basta, riavvia il computer.",
    'err.EFORMAT': 'Non è stato possibile riformattare la chiavetta.',
    'err.ENOSIZE': "L'unità non riporta la propria dimensione, quindi non può essere riformattata.",
    'err.EUNEXPECTED': 'Si è verificato un problema non previsto.',
    'err.ENOTYET': 'Questa versione non è ancora disponibile.',
    'err.EIMAGE': "Non è stato possibile decomprimere l'immagine: potrebbe essere danneggiata. Riprova.",
    'err.ENOSPACE': "Su questo computer non c'è abbastanza spazio libero: per decomprimere l'immagine servono circa 5 GB.",
    'error.report': 'File di diagnosi:',

    // Raspberry Pi. A key ending in .rpi replaces the plain one for that image.
    'step.stick.rpi': 'Scheda',
    'welcome.rpi': 'Raspberry Pi 4 o 5',
    'welcome.rpiNoneTitle': 'Al momento non ci sono versioni pubbliche per Raspberry Pi',
    'welcome.rpiNone': "Se hai già un'immagine di Osmium Sound per Raspberry Pi, sceglila qui: puoi comunque impostare il display e il Wi-Fi prima di scriverla. Se il file finisce in <strong>.img.xz</strong>, estrailo prima e scegli il file <strong>.img</strong>.",
    'welcome.rpiPick': "Scegli un'immagine…",
    'welcome.rpiDesc': 'Osmium Sound funziona sul Raspberry Pi dalla sua scheda di memoria. Puoi scegliere qui il display e il Wi-Fi, prima del primo avvio.',
    'welcome.need1.rpi': 'Un Raspberry Pi 4 o 5.',
    'welcome.need2.rpi': 'Una scheda di memoria da almeno 8 GB e un modo per collegarla a questo computer. Tutto quello che contiene verrà cancellato.',
    'prep.title': 'Prepara il Raspberry Pi',
    'prep.lead': 'Queste scelte vengono scritte sulla scheda, quindi valgono già dal primo avvio. Potrai cambiarle più avanti nelle Impostazioni.',
    'prep.displayTitle': 'Display',
    'prep.display': 'Display collegato',
    'prep.displayAuto': 'HDMI, display ufficiale Raspberry Pi o nessuno',
    'prep.displayPort': '<strong>Raspberry Pi 5:</strong> collega il display alla porta con la scritta CAM/DISP 1. Sulla porta 0 i modelli di questo elenco restano neri. Su un Compute Module usa la DSI1.',
    'prep.displayHint': 'Se il display è collegato con il cavo piatto DSI, scegli il modello esatto: altrimenti lo schermo resta nero.',
    'prep.wifiTitle': 'Wi-Fi',
    'prep.ssid': 'Nome della rete',
    'prep.password': 'Password',
    'prep.show': 'Mostra la password',
    'prep.wifiHint': 'Facoltativo: lascia vuoto se usi il cavo di rete. Maiuscole e minuscole contano. Per una rete aperta lascia vuota la password. Le reti che accettano solo WPA3 non si possono impostare da qui.',
    'prep.summary': 'Al primo avvio',
    'prep.noWifi': 'Non impostato',
    'prep.openWifi': 'rete aperta',
    'select.title.rpi': 'Scegli la scheda di memoria',
    'select.empty.rpi': 'Inserisci la scheda di memoria — comparirà qui automaticamente.',
    'confirm.oversize.rpi': 'Questa unità supera i 256 GB — insolito per una scheda di memoria. Ho verificato che non è un disco esterno.',
    'work.preparing.rpi': 'Preparazione della scheda di memoria',
    'work.leadPrepare.rpi': 'La scheda viene svuotata e riservata alla scrittura. Può richiedere fino a un paio di minuti. Non toglierla.',
    'work.flashing.rpi': 'Scrittura sulla scheda di memoria',
    'work.leadFlash.rpi': 'Non togliere la scheda.',
    'boot.ready.rpi': 'La scheda di memoria è pronta.',
    'boot.title.rpi': 'Avvia il Raspberry Pi',
    'boot.s1.rpi': 'A Raspberry Pi spento, inserisci la scheda.',
    'boot.rpi2': 'Collega il display (sul Raspberry Pi 5, alla porta CAM/DISP 1) e il dispositivo audio. Collega il cavo di rete se non hai impostato il Wi-Fi.',
    'boot.rpi3': "Collega l'alimentazione: Osmium Sound parte da solo.",
    'boot.troubleTitle.rpi': 'Lo schermo resta nero',
    'boot.trouble.rpi': 'Aspetta un paio di minuti: il primo avvio è più lungo. Se resta nero, controlla il cavo piatto, la porta (CAM/DISP 1 sul Raspberry Pi 5) e il modello del display, poi riscrivi la scheda con quello giusto.',
    'setupRpi.s1': 'Al primo avvio la scheda prepara da sola lo spazio per i tuoi dati. Ci vuole un momento: non spegnere il Raspberry Pi.',
    'setupRpi.s2': "Poi compare la configurazione guidata: lingua, rete, nome del lettore e il resto. Puoi seguirla sul touchscreen, oppure da un telefono o computer sulla stessa rete, all'indirizzo mostrato sullo schermo.",
    'setupRpi.wrongTitle': 'Password del Wi-Fi sbagliata?',
    'setupRpi.wrong': 'Correggila nel passo della rete della configurazione guidata. Se non va nemmeno il display, riscrivi la scheda.',
    'finishRpi.title': 'Osmium Sound è pronto sul Raspberry Pi',
    'finishRpi.lead': 'Lascia la scheda inserita: contiene il sistema e le tue impostazioni.',
    'finishRpi.next': 'Interfaccia, sistema operativo e server musicale si aggiornano via OTA dalla schermata Impostazioni. Il display scelto qui viene mantenuto.',
    'finish.another.rpi': "Scrivi un'altra scheda di memoria",
    'err.EGONE.rpi': 'La scheda di memoria è stata scollegata.',
    'err.EREADONLY.rpi': 'La scheda di memoria è protetta da scrittura.',
    'err.ETOOSMALL.rpi': "La scheda di memoria è troppo piccola per quest'immagine.",
    'err.EWRITE.rpi': "Scrittura fallita. Prova con un'altra scheda o un altro lettore.",
    'err.ESSID': 'Il nome della rete deve avere da 1 a 32 caratteri, senza lettere accentate o simboli come le emoji.',
    'err.EWIFIPASS': 'La password del Wi-Fi deve avere da 8 a 63 caratteri, senza lettere accentate.',
    'err.ESETUP': 'Non è stato possibile preparare le scelte di display e Wi-Fi.',
    'err.ENOTRPI': "Questo file non è un'immagine per Raspberry Pi configurabile da qui: può essere per mini PC oppure troppo vecchia.",
    'err.ENOSETUP': "Quest'immagine è troppo vecchia per ricevere da qui il display e il Wi-Fi. Usane una più recente.",
    'err.ENOPANEL': "Quest'immagine non supporta il display scelto. Scegli un altro modello o un'immagine più recente.",
  },
};

let lang = 'en';
const lookup = (key) => STRINGS[lang][key] || STRINGS.en[key];
// The same steps speak of a memory card, not a USB stick, for the Raspberry.
const forCard = () => state.kind === 'rpi' && state.mode !== 'restore';
const t = (key) => (forCard() && lookup(`${key}.rpi`)) || lookup(key) || key;

let textsFor = null;     // what the static texts were last filled in for

function renderTexts() {
  const wanted = `${lang}:${forCard()}`;
  if (textsFor === wanted) return;
  textsFor = wanted;
  document.documentElement.lang = lang;
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    // Several strings carry <strong>/<code> for emphasis, so this is innerHTML.
    // Everything here is our own literal text, never anything from outside.
    el.innerHTML = t(el.dataset.i18n);
  });
  document.getElementById('langEn').classList.toggle('on', lang === 'en');
  document.getElementById('langIt').classList.toggle('on', lang === 'it');
}

// ── helpers ────────────────────────────────────────────────────────────────
const $ = (id) => document.getElementById(id);

function bytes(n) {
  if (!n) return '—';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  let i = 0;
  let v = n;
  while (v >= 1024 && i < units.length - 1) { v /= 1024; i += 1; }
  return `${v.toFixed(v >= 10 || i === 0 ? 0 : 1)} ${units[i]}`;
}

function duration(seconds) {
  if (!seconds || !isFinite(seconds)) return '';
  const s = Math.round(seconds);
  const m = Math.floor(s / 60);
  return m > 0 ? `${m} min ${String(s % 60).padStart(2, '0')} s` : `${s} s`;
}

// ── state ──────────────────────────────────────────────────────────────────
// Which wizard phase each screen belongs to, for the stepper.
const PHASE_OF = {
  welcome: 'stick', setup: 'stick', select: 'stick', confirm: 'stick', work: 'stick',
  boot: 'boot',
  install: 'install', finish: 'install',
  restored: 'stick',   // restoring is a stick job; the stepper is hidden for it
};
// Failures that are put right on the Raspberry form, not by another card.
const SETUP_ERRORS = new Set(['ESSID', 'EWIFIPASS', 'ESETUP', 'ENOSETUP', 'ENOPANEL']);
const PHASE_ORDER = ['stick', 'boot', 'install'];

const state = {
  screen: 'welcome',
  mode: 'install',      // 'install' walks the whole wizard; 'restore' just reformats
  catalog: null,        // { prod: {ok, version, iso, usb}, dev: … } from the manifests
  rpiCatalog: null,     // the same for the Raspberry image: { prod: {ok, version, rpi}, dev: … }
  channel: 'prod',      // 'prod' | 'dev'
  kind: 'iso',          // 'iso' (install on the internal disk) | 'usb' (run from the stick) | 'rpi'
  setup: null,          // Raspberry only: { display, wifi: { ssid, password } | null }
  release: null,        // the image the two choices point at, when there is one
  local: null,          // locally picked image, bypasses the manifest
  imagePromise: null,   // download+verify running in the background
  imageResult: null,
  drives: [],
  selected: null,
  writing: false,
  elevated: true,      // finché l'helper non dice il contrario
  phase: null,
  progress: null,
  error: null,
  lastPhase: 'stick',   // keeps the stepper steady while the error screen shows
};

function show(screen) {
  state.screen = screen;
  if (PHASE_OF[screen]) state.lastPhase = PHASE_OF[screen];
  document.querySelectorAll('.screen').forEach((el) => el.classList.remove('on'));
  $('screen' + screen[0].toUpperCase() + screen.slice(1)).classList.add('on');
  document.querySelector('main').scrollTop = 0;
  render();
}

/** The mini PC and the Raspberry images are published apart, each with its version. */
const catalogFor = (kind) => (kind === 'rpi' ? state.rpiCatalog : state.catalog);

/** The image the two choices point at, or null when that one is not out. */
function chosenRelease() {
  const catalog = catalogFor(state.kind);
  const ch = catalog && catalog[state.channel];
  return ch && ch.ok ? ch[state.kind] || null : null;
}

/** Bytes that end up on the stick: the unpacked disk for the USB image. */
function bytesOnStick() {
  if (state.local) return state.local.size;
  if (state.release) return state.release.rawSize || state.release.size;
  return 0;
}

// ── rendering ──────────────────────────────────────────────────────────────
function renderKind() {
  document.querySelectorAll('[data-only]').forEach((el) => {
    el.hidden = !el.dataset.only.split(' ').includes(state.kind);
  });
  // Only the ISO has an install phase: for the others the third step is the setup.
  $('stepInstallLabel').textContent = t(state.kind === 'iso' ? 'step.install' : 'step.setup');
}

function renderStepper() {
  // Restoring a stick is not part of the three-phase install, so the wizard's
  // progress indicator would only be misleading there.
  const stepper = document.getElementById('stepper');
  stepper.hidden = state.mode === 'restore';
  if (stepper.hidden) return;

  const current = PHASE_OF[state.screen] || state.lastPhase;
  const at = PHASE_ORDER.indexOf(current);
  document.querySelectorAll('.stepper .step').forEach((el) => {
    const i = PHASE_ORDER.indexOf(el.dataset.phase);
    el.classList.toggle('on', i === at);
    el.classList.toggle('done', i < at);
  });
}

function renderFooter() {
  const next = $('btnNext');
  const back = $('btnBack');
  const cancel = $('btnCancel');

  back.hidden = true;
  cancel.hidden = true;
  next.hidden = false;
  next.className = 'btn primary';
  next.disabled = false;

  switch (state.screen) {
    case 'welcome':
      next.textContent = t('btn.continue');
      next.disabled = !(state.release || state.local);
      break;
    case 'setup':
      back.hidden = false;
      back.textContent = t('btn.back');
      next.textContent = t('btn.continue');
      break;
    case 'select':
      back.hidden = false;
      back.textContent = t('btn.back');
      next.textContent = t('btn.continue');
      next.disabled = !state.selected;
      break;
    case 'confirm': {
      back.hidden = false;
      back.textContent = t('btn.back');
      next.textContent = t(state.mode === 'restore' ? 'btn.restore' : 'btn.write');
      next.className = 'btn destroy';
      const needsAck = state.selected && state.selected.oversize;
      next.disabled = Boolean(needsAck) && !$('oversizeAck').checked;
      break;
    }
    case 'work':
      next.hidden = true;
      cancel.hidden = state.writing;      // a write in flight must not be torn off
      cancel.textContent = t('btn.cancel');
      break;
    case 'boot':
      next.textContent = t('btn.continue');
      break;
    case 'install':
      back.hidden = false;
      back.textContent = t('btn.back');
      next.textContent = t('btn.continue');
      break;
    case 'finish':
    case 'restored':
      next.textContent = t('btn.close');
      break;
    case 'error':
      back.hidden = false;
      back.textContent = t('btn.close');
      next.textContent = t('btn.retry');
      break;
    default:
      break;
  }
}

function renderChoices() {
  const cat = catalogFor(state.kind);
  const verOf = (channel) => {
    const ch = cat && cat[channel];
    if (!ch) return '';
    return ch.ok ? ch.version : ch.code === 'ENOTYET' ? t('welcome.notYetShort') : '—';
  };
  $('prodVer').textContent = verOf('prod');
  $('devVer').textContent = verOf('dev');
  document.querySelectorAll('#channelChoices .choice').forEach((el) => {
    el.classList.toggle('sel', !state.local && el.dataset.channel === state.channel);
    el.classList.toggle('dev', el.dataset.channel === 'dev');
  });
  document.querySelectorAll('#kindChoices .choice').forEach((el) => {
    el.classList.toggle('sel', el.dataset.kind === state.kind);
  });
}

/** Neither channel has a Raspberry image out: one from disk is the only way. */
function rpiUnpublished() {
  const cat = state.kind === 'rpi' && !state.local && state.rpiCatalog;
  return Boolean(cat) && Object.values(cat).every((ch) => !ch.ok && ch.code === 'ENOTYET');
}

function renderWelcome() {
  renderChoices();
  const unpublished = rpiUnpublished();
  $('rpiNone').hidden = !unpublished;
  $('releaseCard').hidden = unpublished;
  $('useLocal').hidden = unpublished;
  $('releaseCard').classList.toggle('missing', false);
  if (state.local) {
    $('releaseTag').textContent = t('welcome.localPicked');
    $('releaseSize').textContent = bytes(state.local.size);
  } else if (state.release) {
    $('releaseTag').textContent = state.release.name;
    $('releaseSize').textContent = bytes(state.release.size);
  } else if (catalogFor(state.kind)) {
    $('releaseTag').textContent = t('welcome.notYet');
    $('releaseSize').textContent = '';
    $('releaseCard').classList.toggle('missing', true);
  } else {
    $('releaseTag').textContent = t('welcome.loading');
    $('releaseSize').textContent = '';
  }
}

function renderDrives() {
  const list = $('driveList');
  const empty = $('driveEmpty');
  const imageSize = bytesOnStick();

  list.textContent = '';
  empty.hidden = state.drives.length > 0;

  state.drives.forEach((d) => {
    const tooSmall = imageSize > 0 && d.size > 0 && d.size < imageSize;
    const blocked = d.isReadOnly || tooSmall;

    const btn = document.createElement('button');
    btn.className = 'drive' + (state.selected && state.selected.device === d.device ? ' sel' : '');
    if (blocked) btn.setAttribute('disabled', '');

    const box = document.createElement('div');
    const name = document.createElement('div');
    name.className = 'name';
    name.textContent = d.description || d.displayName;
    const meta = document.createElement('div');
    meta.className = 'meta';
    meta.textContent = d.device + (d.mountpoints.length ? ' · ' + d.mountpoints.join(', ') : '');
    box.append(name, meta);

    if (blocked) {
      const warn = document.createElement('div');
      warn.className = 'warn';
      warn.textContent = d.isReadOnly ? t('select.readonly') : t('select.toosmall');
      box.append(warn);
    }

    const cap = document.createElement('span');
    cap.className = 'cap';
    cap.textContent = bytes(d.size);

    btn.append(box, cap);
    if (!blocked) {
      btn.addEventListener('click', () => {
        state.selected = d;
        render();
      });
    }
    list.append(btn);
  });
}

function renderConfirm() {
  if (!state.selected) return;
  const restoring = state.mode === 'restore';
  $('confirmTitle').textContent = t(restoring ? 'restore.title' : 'confirm.title');
  $('confirmWarnTitle').textContent = t(restoring ? 'restore.warnTitle' : 'confirm.warnTitle');
  $('confirmWarnBody').textContent = t(restoring ? 'restore.warnBody' : 'confirm.warnBody');
  $('confirmTarget').textContent =
    `${state.selected.description || state.selected.displayName} — ${bytes(state.selected.size)} (${state.selected.device})`;
  $('oversizeWrap').hidden = !state.selected.oversize;

  const setup = restoring || state.kind !== 'rpi' ? null : state.setup;
  $('confirmSetup').hidden = !setup;
  if (setup) {
    const option = [...$('setupDisplay').options].find((o) => o.value === setup.display);
    $('confirmDisplay').textContent = option ? option.textContent : setup.display;
    $('confirmWifi').textContent = !setup.wifi ? t('prep.noWifi')
      : setup.wifi.password ? setup.wifi.ssid : `${setup.wifi.ssid} (${t('prep.openWifi')})`;
  }
}

function renderSetupError(code) {
  state.setupError = code || null;
  $('setupError').hidden = !state.setupError;
  $('setupError').textContent = state.setupError ? t('err.' + state.setupError) : '';
}

function renderWork() {
  const phase = state.phase || 'starting';
  $('workTitle').textContent = t('work.' + phase) || '';
  $('workLead').textContent =
    phase === 'downloading' ? t('work.leadDownload')
      : phase === 'unpacking' ? t('work.leadUnpack')
      : phase === 'starting' ? t(state.elevated ? 'work.leadElevate' : 'work.leadDirect')
        : phase === 'formatting' ? t('work.leadFormat')
        : phase === 'preparing' ? t('work.leadPrepare')
          : t('work.leadFlash');

  const bar = $('workBar');
  const p = state.progress;
  let pct = null;
  if (p && p.total) pct = (p.received / p.total) * 100;
  else if (p && typeof p.percentage === 'number') pct = p.percentage;

  if (pct === null) {
    bar.classList.add('indeterminate');
    bar.firstElementChild.style.width = '';
    $('workLeft').textContent = '';
    $('workRight').textContent = '';
    return;
  }

  bar.classList.remove('indeterminate');
  bar.firstElementChild.style.width = Math.max(0, Math.min(100, pct)).toFixed(1) + '%';

  const done = p.received !== undefined ? p.received : p.position;
  const total = p.total !== undefined ? p.total : p.size;
  $('workLeft').textContent = `${bytes(done)} / ${bytes(total)} · ${pct.toFixed(0)}%`;
  $('workRight').textContent = [
    p.speed ? `${bytes(p.speed)}/s` : '',
    p.eta ? duration(p.eta) : '',
  ].filter(Boolean).join(' · ');
}

function renderError() {
  const err = state.error || {};
  $('errorLead').textContent = t('err.' + err.code) || err.message || '';
  const lines = [`${err.code || 'EUNKNOWN'}: ${err.message || ''}`];
  if (err.progressFile) lines.push('', `${t('error.report')} ${err.progressFile}`);
  $('errorDetail').textContent = lines.join('\n');
}

function render() {
  renderTexts();
  renderKind();
  renderStepper();
  renderWelcome();
  if (state.screen === 'select') renderDrives();
  if (state.screen === 'setup') renderSetupError(state.setupError);
  if (state.screen === 'confirm') renderConfirm();
  if (state.screen === 'work') renderWork();
  if (state.screen === 'error') renderError();
  renderFooter();
}

function fail(err) {
  state.error = err;
  state.writing = false;
  show('error');
}

// ── flow ───────────────────────────────────────────────────────────────────
async function loadManifest() {
  const res = await window.flasher.fetchManifest();
  state.catalog = res.ok ? res.catalog : null;
  state.rpiCatalog = res.ok ? res.rpiCatalog : null;
  renderReleaseError();
  if (!state.local) state.release = chosenRelease();
  render();
}

function renderReleaseError() {
  // Production that cannot be read is the one real failure: the development
  // channel simply may not be out yet.
  const catalog = catalogFor(state.kind);
  const prod = !state.local && catalog && catalog.prod;
  if (prod && !prod.ok && prod.code !== 'ENOTYET') {
    $('releaseError').hidden = false;
    $('releaseError').textContent = t('err.' + prod.code) || prod.message;
  } else {
    $('releaseError').hidden = true;
  }
}

/** A different image was chosen: whatever was fetched for the old one goes. */
function choose(channel, kind) {
  if (channel) state.channel = channel;
  if (kind) state.kind = kind;
  const next = chosenRelease();
  const changed = (next && next.name) !== (state.release && state.release.name);
  const hadLocal = Boolean(state.local);
  state.local = null;
  renderReleaseError();
  if (!hadLocal && !changed) {
    render();
    return;
  }
  if (state.imagePromise) window.flasher.cancelImage();
  state.imagePromise = null;
  state.imageResult = null;
  state.release = next;
  render();
}

/** Reads the Raspberry form; the main process owns the rules it must meet. */
async function acceptSetup() {
  const display = $('setupDisplay').value;
  const ssid = $('setupSsid').value;
  const password = $('setupPassword').value;
  const setup = { display, wifi: ssid || password ? { ssid, password } : null };
  const res = await window.flasher.checkSetup(setup);
  if (state.screen !== 'setup') return;      // went back in the meantime
  renderSetupError(res.ok ? null : res.code);
  if (!res.ok) {
    $('setupError').scrollIntoView({ block: 'nearest' });
    return;
  }
  state.setup = setup;
  show('select');
}

function startImagePrepare() {
  if (state.local || state.imagePromise || !state.release) return;
  const release = state.release;
  const promise = window.flasher.prepareImage(release).then((res) => {
    // A choice changed meanwhile: this result belongs to an image no longer wanted.
    if (res.ok && state.imagePromise === promise) state.imageResult = res;
    return res;
  });
  state.imagePromise = promise;
}

/** Back to the top of phase 1, keeping the image already downloaded. */
function restartForAnotherStick() {
  state.selected = null;
  state.error = null;
  state.progress = null;
  state.phase = null;
  show('select');
}

async function runRestore() {
  show('work');
  state.writing = true;
  state.phase = 'starting';
  state.progress = null;
  render();

  const res = await window.flasher.restore({ devicePath: state.selected.device });

  state.writing = false;
  if (!res.ok) return fail(res);
  show('restored');
}

async function runWrite() {
  show('work');
  state.phase = state.local ? 'starting' : 'downloading';
  state.progress = null;
  render();

  // Wait for the background download+verify that started when we left the
  // welcome screen; a hand-picked file has nothing to wait for.
  let img = state.local;
  if (!img) {
    const res = await state.imagePromise;
    if (!res.ok) {
      state.imagePromise = null;   // let a retry start a fresh attempt
      return fail(res);
    }
    img = res;
  }

  state.writing = true;
  state.phase = 'starting';
  state.progress = null;
  state.elevated = true;
  render();

  const res = await window.flasher.write({
    devicePath: state.selected.device,
    imagePath: img.file,
    imageSize: img.size,
    verify: true,
    setup: state.kind === 'rpi' ? state.setup : undefined,
  });

  state.writing = false;
  if (!res.ok) return fail(res);
  show('boot');
}

// ── wiring ─────────────────────────────────────────────────────────────────
window.addEventListener('DOMContentLoaded', async () => {
  const info = await window.flasher.info();
  $('appVersion').textContent = 'v' + info.version;
  lang = /^it/i.test(info.locale || '') ? 'it' : 'en';
  render();

  $('langEn').addEventListener('click', () => { lang = 'en'; render(); });
  $('langIt').addEventListener('click', () => { lang = 'it'; render(); });

  window.flasher.onImageProgress((p) => {
    if (state.writing) return;              // the write's own progress takes over
    state.phase = p.phase;
    state.progress = p;
    if (state.screen === 'work') renderWork();
  });

  window.flasher.onDrives((list) => {
    state.drives = list;
    // A stick pulled out mid-selection must not stay selected.
    if (state.selected && !list.some((d) => d.device === state.selected.device)) {
      state.selected = null;
      if (state.screen === 'confirm') show('select');
    }
    if (state.screen === 'select') render();
  });

  window.flasher.onWriteProgress((event) => {
    // Sent before anything is written: on a drive we can already open for
    // writing there is no password prompt coming, so we must not announce one.
    if (event.type === 'elevation') {
      state.elevated = event.elevated !== false;
      if (state.screen === 'work') renderWork();
      return;
    }
    if (event.type === 'progress') {
      state.phase = event.stage === 'verifying' ? 'verifying'
        : event.stage === 'formatting' ? 'formatting' : 'flashing';
      state.progress = event;
    } else if (event.type === 'stage') {
      state.phase = event.stage;
    }
    if (state.screen === 'work') renderWork();
  });

  document.querySelectorAll('#channelChoices .choice').forEach((el) => {
    el.addEventListener('click', () => choose(el.dataset.channel, null));
  });
  document.querySelectorAll('#kindChoices .choice').forEach((el) => {
    el.addEventListener('click', () => choose(null, el.dataset.kind));
  });

  const pickLocal = async (rpiOnly) => {
    const res = await window.flasher.pickImage();
    if (!res.ok) return;
    if (rpiOnly && !res.raspberry) {
      $('releaseError').textContent = t('err.ENOTRPI');
      $('releaseError').hidden = false;
      $('releaseError').scrollIntoView({ block: 'nearest' });
      return;
    }
    if (state.imagePromise) window.flasher.cancelImage();
    state.imagePromise = null;
    state.imageResult = null;
    state.local = res;
    state.release = null;
    // The file says which of the three it is, and so which screens follow.
    state.kind = res.raspberry ? 'rpi' : /\.img(\.xz)?$/i.test(res.file) ? 'usb' : 'iso';
    renderReleaseError();
    render();
  };
  $('useLocal').addEventListener('click', () => pickLocal(false));
  $('rpiPick').addEventListener('click', () => pickLocal(true));

  $('anotherStick').addEventListener('click', restartForAnotherStick);

  $('restoreStick').addEventListener('click', () => {
    state.mode = 'restore';
    state.selected = null;
    window.flasher.watchDrives();
    show('select');
  });
  $('oversizeAck').addEventListener('change', renderFooter);
  $('setupShow').addEventListener('change', () => {
    $('setupPassword').type = $('setupShow').checked ? 'text' : 'password';
  });

  const { panels } = await window.flasher.setupPanels();
  panels.forEach((p) => {
    const option = document.createElement('option');
    option.value = p.id;
    option.textContent = p.detail ? `${p.name} — ${p.detail}` : p.name;
    $('setupDisplay').append(option);
  });

  $('btnNext').addEventListener('click', () => {
    switch (state.screen) {
      case 'welcome':
        startImagePrepare();
        window.flasher.watchDrives();
        show(state.kind === 'rpi' ? 'setup' : 'select');
        break;
      case 'setup':
        acceptSetup();
        break;
      case 'select':
        show('confirm');
        break;
      case 'confirm':
        if (state.mode === 'restore') runRestore(); else runWrite();
        break;
      case 'boot':
        show('install');
        break;
      case 'install':
        show('finish');
        break;
      case 'finish':
      case 'restored':
        window.close();
        break;
      case 'error':
        show(SETUP_ERRORS.has(state.error && state.error.code) ? 'setup'
          : state.selected ? 'select' : 'welcome');
        state.error = null;
        if (!state.local && !state.release) loadManifest();
        break;
      default:
        break;
    }
  });

  $('btnBack').addEventListener('click', () => {
    if (state.screen === 'select') {
      const toSetup = forCard();
      state.mode = 'install';
      show(toSetup ? 'setup' : 'welcome');
    } else if (state.screen === 'setup') show('welcome');
    else if (state.screen === 'confirm') show('select');
    else if (state.screen === 'install') show('boot');
    else if (state.screen === 'error') window.close();
  });

  $('btnCancel').addEventListener('click', async () => {
    await window.flasher.cancelImage();
    state.imagePromise = null;
    show('select');
  });

  await loadManifest();
});
