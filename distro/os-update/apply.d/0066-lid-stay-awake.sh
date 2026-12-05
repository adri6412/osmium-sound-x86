# shellcheck shell=sh
# 0066 — laptop: alla chiusura del coperchio l'apparecchio resta acceso.
#
# Osmium è un lettore sempre acceso: con il coperchio chiuso deve continuare a
# suonare e restare raggiungibile (companion app, http://hifiplayer.local, web
# UI di Lyrion). Il default di logind è sospendere alla chiusura del lid, che
# taglierebbe audio e rete — quindi si ignora l'interruttore del coperchio in
# tutti i casi: a batteria, con alimentatore e in dock. È la politica di
# default; un sito che voglia il contrario può aggiungere un file con numero
# più alto in questa directory per sovrascriverla.
#
# Stesso contenuto in distro/config/includes.chroot/etc/systemd/logind.conf.d/
# hifi-lid.conf (per le immagini nuove) — tenere allineati.
#
# Dopo il write si ricarica logind con SIGHUP (rilegge la config senza chiudere
# le sessioni, al contrario di un restart). Un desktop senza coperchio non
# riceve mai eventi lid, quindi la regola è innocua lì.

mkdir -p /etc/systemd/logind.conf.d 2>/dev/null || true

ensure_file_content /etc/systemd/logind.conf.d/hifi-lid.conf 644 root:root <<'EOF'
# HiFi Player — on a laptop, closing the lid must NOT suspend the appliance.
#
# Osmium turns the machine into an always-on media player: it has to keep
# playing and stay reachable (companion app, http://hifiplayer.local, the
# Lyrion web UI) with the lid shut. logind's stock behaviour is to suspend on
# lid close, which would cut the audio and drop the network — so ignore the lid
# switch in every case: on battery, on external power, and when docked. This is
# the default policy; a site that wants the opposite can drop a higher-numbered
# file in this directory to override it.
#
# Same content in distro/os-update/apply.d/0066-lid-stay-awake.sh (for devices
# already in the field) — keep the two in step.
[Login]
HandleLidSwitch=ignore
HandleLidSwitchExternalPower=ignore
HandleLidSwitchDocked=ignore
EOF

if migration_changed; then
    systemctl reload systemd-logind 2>/dev/null \
        || systemctl kill -s HUP systemd-logind 2>/dev/null \
        || true
fi
