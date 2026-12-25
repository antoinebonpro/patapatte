// Patapatte pour Mac : une fenêtre transparente, traversée par les clics, où vit l'animal.
import Cocoa
import WebKit

// Fonctions privées de macOS : seul moyen de masquer la flèche quand une autre appli est devant.
@_silgen_name("_CGSDefaultConnection") func connexionEcran() -> Int32
@_silgen_name("CGSSetConnectionProperty") func reglerConnexion(_ c: Int32, _ cible: Int32, _ cle: CFString, _ val: CFTypeRef) -> Int32

final class Point: NSView {
    override func draw(_ r: NSRect) {
        let p = NSBezierPath(ovalIn: bounds.insetBy(dx: 2, dy: 2))
        NSColor(red: 0.17, green: 0.09, blue: 0.21, alpha: 1).setFill(); p.fill()
        NSColor.white.setStroke(); p.lineWidth = 2; p.stroke()
    }
}

final class App: NSObject, NSApplicationDelegate, WKScriptMessageHandler, WKNavigationDelegate {
    var fenetre: NSWindow!, web: WKWebView!, barre: NSStatusItem!, minuteur: Timer?
    var derniere = NSPoint(x: -1, y: -1), catalogue: [String: [[String]]] = [:], etat: [String: Any] = [:]
    var point: NSWindow!, enPoint = true, masquee = false
    var pause = false, charge = false, derniereMolette = Date.distantPast

    func applicationDidFinishLaunching(_ n: Notification) {
        let conf = WKWebViewConfiguration()
        conf.userContentController.add(self, name: "app")
        conf.mediaTypesRequiringUserActionForPlayback = []
        let ecran = ecranSouris()
        web = WKWebView(frame: NSRect(origin: .zero, size: ecran.frame.size), configuration: conf)
        web.setValue(false, forKey: "drawsBackground")
        web.autoresizingMask = [.width, .height]
        web.navigationDelegate = self
        fenetre = NSWindow(contentRect: ecran.frame, styleMask: .borderless, backing: .buffered, defer: false)
        fenetre.isOpaque = false; fenetre.backgroundColor = .clear; fenetre.hasShadow = false
        fenetre.ignoresMouseEvents = true
        fenetre.level = .screenSaver
        fenetre.collectionBehavior = [.canJoinAllSpaces, .fullScreenAuxiliary, .stationary, .ignoresCycle]
        fenetre.contentView = web
        fenetre.setFrame(ecran.frame, display: true)
        fenetre.orderFrontRegardless()

        point = NSWindow(contentRect: NSRect(x: 0, y: 0, width: 14, height: 14), styleMask: .borderless, backing: .buffered, defer: false)
        point.isOpaque = false; point.backgroundColor = .clear; point.hasShadow = false; point.ignoresMouseEvents = true
        point.level = NSWindow.Level(rawValue: NSWindow.Level.screenSaver.rawValue + 1)
        point.collectionBehavior = fenetre.collectionBehavior
        point.contentView = Point()
        enPoint = UserDefaults.standard.object(forKey: "point") as? Bool ?? true
        _ = reglerConnexion(connexionEcran(), connexionEcran(), "SetsCursorInBackground" as CFString, kCFBooleanTrue)
        fleche(masquer: enPoint)

        barre = NSStatusBar.system.statusItem(withLength: NSStatusItem.squareLength)
        barre.button?.image = NSImage(systemSymbolName: "pawprint.fill", accessibilityDescription: "Patapatte")
        barre.menu = NSMenu()

        let res = Bundle.main.resourceURL!
        web.loadFileURL(res.appendingPathComponent("bureau.html"), allowingReadAccessTo: res)

        NSEvent.addGlobalMonitorForEvents(matching: [.leftMouseDown, .rightMouseDown, .otherMouseDown, .scrollWheel]) { [weak self] e in
            guard let s = self, !s.pause else { return }
            switch e.type {
            case .leftMouseDown: s.js(e.clickCount == 2 ? "scene.faire('cri')" : "scene.clic(0)")
            case .rightMouseDown: s.js("scene.clic(2)")
            case .otherMouseDown: s.js("scene.clic(1)")
            default: // une roulade seulement sur un défilement franc, au plus toutes les 4 s
                if abs(e.scrollingDeltaY) > 25, Date().timeIntervalSince(s.derniereMolette) > 4 { s.derniereMolette = Date(); s.js("scene.molette()") }
            }
        }
        minuteur = Timer(timeInterval: 1.0 / 120, repeats: true) { [weak self] _ in self?.suivre() }
        RunLoop.main.add(minuteur!, forMode: .common)
    }

    func ecranSouris() -> NSScreen { NSScreen.screens.first { NSMouseInRect(NSEvent.mouseLocation, $0.frame, false) } ?? NSScreen.main ?? NSScreen.screens[0] }
    func js(_ s: String) { if charge { web.evaluateJavaScript(s + ";0") } }

    // La flèche revient d'elle-même si l'appli s'arrête : macOS annule le masquage.
    func fleche(masquer: Bool) {
        if masquer != masquee { masquee = masquer; if masquer { CGDisplayHideCursor(CGMainDisplayID()) } else { CGDisplayShowCursor(CGMainDisplayID()) } }
        if masquer { placerPoint(NSEvent.mouseLocation); point.orderFrontRegardless() } else { point.orderOut(nil) }
    }
    func placerPoint(_ p: NSPoint) { point.setFrameOrigin(NSPoint(x: p.x - 7, y: p.y - 7)) }

    func suivre() {
        let p = NSEvent.mouseLocation
        if masquee, p != derniere { placerPoint(p) }
        if pause || p == derniere { return }
        derniere = p
        let f = ecranSouris().frame
        if fenetre.frame != f { fenetre.setFrame(f, display: true) }
        js("scene.souris(\(p.x - f.minX),\(f.maxY - p.y))")
    }

    func webView(_ w: WKWebView, didFinish n: WKNavigation!) {
        charge = true
        if let c = UserDefaults.standard.string(forKey: "compagnon") { charger(c) { _ in } }
    }

    func charger(_ code: String, fini: @escaping (Bool) -> Void) {
        web.callAsyncJavaScript("return charger(code)", arguments: ["code": code], in: nil, in: .page) { r in
            if case .success(let v) = r { fini(v as? Bool ?? false) } else { fini(false) }
        }
    }

    func userContentController(_ c: WKUserContentController, didReceive m: WKScriptMessage) {
        guard let d = m.body as? [String: Any] else { return }
        if let cat = d["catalogue"] as? [String: [[String]]] { catalogue = cat }
        if let e = d["etat"] as? [String: Any] { etat = e }
        if charge, let code = d["code"] as? String { UserDefaults.standard.set(code, forKey: "compagnon") }
        menu()
    }

    func menu() {
        let m = barre.menu!; m.removeAllItems()
        func sous(_ titre: String, _ cle: String, _ liste: [(Any, String)], _ actuel: Any?) {
            let s = NSMenu()
            for (val, nom) in liste {
                let i = s.addItem(withTitle: nom, action: #selector(choix(_:)), keyEquivalent: ""); i.target = self
                i.representedObject = [cle, val]
                i.state = "\(val)" == "\(actuel ?? "")" ? .on : .off
            }
            m.addItem(withTitle: titre, action: nil, keyEquivalent: "").submenu = s
        }
        func cat(_ c: String) -> [(Any, String)] { (catalogue[c] ?? []).map { ($0[0], $0[1]) } }
        func item(_ t: String, _ a: Selector, _ on: Bool = false, _ k: String = "") { let i = m.addItem(withTitle: t, action: a, keyEquivalent: k); i.target = self; i.state = on ? .on : .off }
        sous("Animal", "variante", cat("variante"), etat["id"])
        sous("Accessoire", "accessoire", cat("accessoire"), etat["accessoire"])
        sous("Traînée", "trainee", cat("trainee"), etat["trainee"])
        sous("Taille", "taille", [(0.6, "Mini"), (1.0, "Normale"), (1.5, "Grande"), (2.2, "Géante")].map { ($0.0 as NSNumber, $0.1) }, etat["taille"])
        sous("Nombre d’animaux", "bande", (1...6).map { ($0 as NSNumber, "\($0)") }, etat["bande"])
        m.addItem(.separator())
        item("Coller un compagnon de l’atelier", #selector(coller))
        item("Un point à la place de la flèche", #selector(changerPoint), enPoint)
        item("Sons", #selector(sons), etat["son"] as? Bool ?? false)
        item("Pause", #selector(basculer), pause)
        m.addItem(.separator())
        item("Quitter Patapatte", #selector(quitter), false, "q")
    }

    @objc func choix(_ i: NSMenuItem) {
        guard let r = i.representedObject as? [Any] else { return }
        web.callAsyncJavaScript("choisir(cle, val)", arguments: ["cle": r[0], "val": r[1]], in: nil, in: .page)
    }
    @objc func coller() {
        charger(NSPasteboard.general.string(forType: .string) ?? "") { ok in
            if ok { return }
            let a = NSAlert(); a.messageText = "Aucun compagnon dans le presse-papiers"
            a.informativeText = "Dans l’atelier, clique sur « Copier le lien », puis réessaie."
            NSApp.activate(ignoringOtherApps: true); a.runModal()
        }
    }
    @objc func changerPoint() { enPoint.toggle(); UserDefaults.standard.set(enPoint, forKey: "point"); fleche(masquer: enPoint && !pause); menu() }
    @objc func sons() { js("choisir('son', !etat.son)") }
    @objc func basculer() { pause.toggle(); js("scene.pause=\(pause)"); pause ? fenetre.orderOut(nil) : fenetre.orderFrontRegardless(); fleche(masquer: enPoint && !pause); menu() }
    @objc func quitter() { NSApp.terminate(nil) }
}

let app = NSApplication.shared, delegue = App()
app.delegate = delegue
app.setActivationPolicy(.accessory)
app.run()
