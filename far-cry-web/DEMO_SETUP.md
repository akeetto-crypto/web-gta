# Far Cry 2004 — Demo resource preparation

The first single-player demo is the **Fort** mission. The archived installer is approximately 497 MB.

## Verified download references

- [Far Cry Demo #1 on ModDB](https://www.moddb.com/games/far-cry/downloads/far-cry-demo-1) — filename `farcry_demo.zip`, 521,044,255 bytes, published January 22, 2004.
- [AusGamers mirror listing](https://www.ausgamers.com/files/download/10264/far-cry-demo) — filename `DemoFarCry.zip`, 521,044,461 bytes.
- [Frag-Net archive listing](https://frag-net.com/game_farcry.html) — lists the original demo and the separate Research demo addon.

The ModDB listing reports MD5 `9512442088bd05311438821629fe265a`. AusGamers reports MD5 `d5f389d6b99c1d69f0491c3e03e50877`; these are different archive builds/mirrors and should not be treated as interchangeable checksum values.

## Important: installer ZIP is not the browser game bundle

Do **not** upload the 497 MB installer ZIP directly to the web viewer and expect a level to appear. It contains the Windows demo installer payload, not a prepared browser-ready directory.

1. Download the demo ZIP on a Windows PC.
2. Extract the ZIP with 7-Zip or Windows' built-in archive support.
3. Run the included installer and install the demo to a folder.
4. In the installed demo directory, locate the level resource files. The browser loader needs the actual `.cry` level file and its matching `level.pak`, plus the PAK archives containing the level's models and textures.
5. Zip the **installed demo folder**, preserving all subfolders, or select the installed folder directly in the desktop browser.
6. In the web viewer choose that folder/ZIP and load the discovered Fort level.

The original installer is a Windows executable workflow; it cannot be installed natively from iPhone Safari. Once the installed demo folder has been prepared on a computer, the resulting ZIP can be transferred to the iPhone through Files/iCloud Drive and selected in Safari.

## Browser project constraints

- Game assets remain local in the browser; they are not committed to this repository or uploaded to the hosting provider.
- The demo provides a limited Fort mission, not the complete Far Cry campaign.
- The current milestone parses and displays original level geometry and textures in a free-fly viewer. It does not yet implement the FPS player controller, collision, weapons, enemy AI, mission logic, vehicles, save/load, audio, or cutscenes.
