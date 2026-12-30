# bro.chadbb

**U. Labs · Workout log for Android and the web**

[Download the Android APK](https://ugly.group/software/ChadBB-1.0.0.apk) · [Open the workout](https://ugly.group/software/chadbb/) · [Release files](https://github.com/somejwm/chadbb/releases/tag/v1.0.0)

Choose Workout A or B, enter your reps and weight, and tap **Log set**. The rest clock runs while you check your next exercise or watch Charles demonstrate how a shirt moves as his shoulders rise. Edit either workout or find a replacement from 711 exercises.

## Android

Download the signed **ChadBB-1.0.0.apk** and open it on your phone. Follow the system installer prompts. The app appears as **ChadBB**. This direct download is a public preview signed with the project's test certificate. It has the same package ID, version and signing certificate as the initial 1.0.0 test build. Existing testers can keep their installation.

The app targets Android 16 and declares Android 8.0 as its minimum. Use an up-to-date Android System WebView. The app requests no Internet, storage or camera permission.

## Web and Apple ☹️

Use [the browser edition](https://ugly.group/software/chadbb/) on iPhone or iPad. There is no native Apple download in this release. On a desktop you can also download **ChadBB-reeWeb.html** from Releases and open the file offline in a current browser.

## Storage

Each installation and browser origin keeps its own data. Use **Logbook → Export CSV** before clearing app data, moving a standalone file or uninstalling. The CSV is a record of completed sets. It excludes habits and settings. There is no account, cloud sync or automatic form assessment.

## Build

With Node.js 20 or later, run `node src/build.cjs` from the repository root. It writes the portable file to **out/ChadBB-reeWeb.html**, generates the installable website in **out/reeWeb** and prepares the Android assets. Serve the web folder over HTTPS or localhost to enable offline caching. No npm packages are required for this build.

On Windows, install a current JDK, PowerShell 7.2 or later, Android SDK Platform 36 and Build Tools 36.0.0. Set JAVA_HOME and ANDROID_HOME. Run `./Android/Build.ps1` in PowerShell after the web build. It produces **Android/out/ChadBB-Android.apk** and generates your own local test key. Keep the key private. A locally signed APK cannot update the published build in place.

To run the browser tests, make playwright-core available to Node and set CHROME to the Chrome executable. Run `node src/check.cjs`. The tests use synthetic workout records in isolated browser contexts.

## Credits

[MoveKit exercise data](https://github.com/movekit-dev/exercise-database) is licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The app selects English fields, reformats equipment labels and indexes names, aliases, patterns, muscles and equipment. The ten starter exercises use original illustrations. [Anton](src/assets/anton-license.txt) and [DM Sans](src/assets/dm-sans-license.txt) include their respective font notices.

ChadBB artwork and Charles reels are part of the U. Labs project. The data and font licenses apply to their respective materials.
