// ULTRON App Launcher & System Tray nativo per Windows (zero dipendenze, compilato con csc.exe).
// - Avvia automaticamente `node server.js` in background invisibile (e Ollama se serve).
// - Apre ULTRON in una finestra app dedicata (senza barra indirizzi né schede browser).
// - Mostra stato live vicino all'orologio con menu completo: Apri, Azienda, Google, Riavvia, Ferma, Chiudi tutto.
// - Se rilanciato mentre è già attivo, riapre subito la finestra di ULTRON.
using System;
using System.Diagnostics;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.IO;
using System.Net;
using System.Runtime.InteropServices;
using System.Threading;
using System.Windows.Forms;
using Microsoft.Win32;

namespace UltronTray
{
    sealed class HotkeyWindow : NativeWindow, IDisposable
    {
        const int WM_HOTKEY = 0x0312;
        const uint MOD_ALT = 0x0001;
        const uint VK_SPACE = 0x20;
        const int HOTKEY_ID = 0x554C;

        [DllImport("user32.dll")]
        static extern bool RegisterHotKey(IntPtr hWnd, int id, uint fsModifiers, uint vk);
        [DllImport("user32.dll")]
        static extern bool UnregisterHotKey(IntPtr hWnd, int id);

        readonly Action OnTrigger;
        public bool Registered { get; private set; }

        public HotkeyWindow(Action onTrigger)
        {
            OnTrigger = onTrigger;
            CreateHandle(new CreateParams());
            Registered = RegisterHotKey(Handle, HOTKEY_ID, MOD_ALT, VK_SPACE);
        }

        protected override void WndProc(ref Message m)
        {
            if (m.Msg == WM_HOTKEY && m.WParam.ToInt32() == HOTKEY_ID)
            {
                try { if (OnTrigger != null) OnTrigger(); } catch { }
            }
            base.WndProc(ref m);
        }

        public void Dispose()
        {
            try { if (Registered) UnregisterHotKey(Handle, HOTKEY_ID); } catch { }
            try { DestroyHandle(); } catch { }
        }
    }

    static class Program
    {
        [DllImport("user32.dll", SetLastError = true)]
        static extern bool DestroyIcon(IntPtr hIcon);

        const string RunRegPath = @"Software\Microsoft\Windows\CurrentVersion\Run";
        const string RunRegName = "UltronAI";

        static string BaseUrl = "http://127.0.0.1:7777";
        static string ProjectRoot = "";
        static bool AutoOpen = true;
        static NotifyIcon Tray;
        static ToolStripMenuItem StatusItem;
        static ToolStripMenuItem StartStopItem;
        static ToolStripMenuItem AutostartItem;
        static HotkeyWindow HotkeyWin;
        static System.Windows.Forms.Timer PollTimer;
        static Icon OnlineIcon;
        static Icon OfflineIcon;
        static Process ServerProc;
        static bool ServerOnline = false;
        static readonly object ProcLock = new object();

        [STAThread]
        static void Main(string[] args)
        {
            // Modalità helper: esporta l'icona .ico per il collegamento Desktop.
            if (args.Length >= 2 && args[0] == "--export-ico")
            {
                ExportIcoFile(args[1]);
                return;
            }

            for (int i = 0; i < args.Length; i++)
            {
                if (args[i] == "--root" && i + 1 < args.Length) ProjectRoot = args[++i];
                else if (args[i] == "--no-open") AutoOpen = false;
                else if (args[i].StartsWith("http", StringComparison.OrdinalIgnoreCase)) BaseUrl = args[i].TrimEnd('/');
            }

            if (string.IsNullOrWhiteSpace(ProjectRoot))
            {
                string exeDir = AppDomain.CurrentDomain.BaseDirectory;
                string parent = Directory.GetParent(exeDir.TrimEnd('\\', '/')).FullName;
                ProjectRoot = File.Exists(Path.Combine(parent, "server.js")) ? parent : exeDir;
            }

            bool created;
            using (var mutex = new Mutex(true, "Global\\UltronAiTrayMutex", out created))
            {
                // Se l'app tray è già attiva, riapri subito la finestra dedicata di ULTRON.
                if (!created)
                {
                    OpenAppWindow(BaseUrl, 1440, 920);
                    return;
                }

                Application.EnableVisualStyles();
                Application.SetCompatibleTextRenderingDefault(false);

                string customIco = Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "ultron.ico");
                OnlineIcon = LoadCustomIcon(customIco) ?? BuildReactorIcon(Color.FromArgb(255, 45, 45), Color.FromArgb(94, 242, 255));
                OfflineIcon = BuildReactorIcon(Color.FromArgb(110, 120, 130), Color.FromArgb(170, 180, 190));

                var menu = new ContextMenuStrip();
                StatusItem = new ToolStripMenuItem("ULTRON · avvio in corso…") { Enabled = false };
                menu.Items.Add(StatusItem);
                menu.Items.Add(new ToolStripSeparator());
                menu.Items.Add("Apri ULTRON", null, (s, e) => OpenAppWindow(BaseUrl, 1440, 920));
                menu.Items.Add("Apri Azienda (62 agenti)", null, (s, e) => OpenAppWindow(BaseUrl + "/company.html", 1360, 880));
                menu.Items.Add("Apri Google (Gmail / Calendar / YT)", null, (s, e) => OpenAppWindow(BaseUrl + "/google.html", 960, 780));
                menu.Items.Add(new ToolStripSeparator());
                StartStopItem = new ToolStripMenuItem("Avvia server ULTRON", null, (s, e) => ToggleServer());
                menu.Items.Add(StartStopItem);
                menu.Items.Add("Riavvia server ULTRON", null, (s, e) => RestartServer());
                AutostartItem = new ToolStripMenuItem("Avvia con Windows", null, (s, e) => ToggleAutostart())
                {
                    Checked = IsAutostartEnabled()
                };
                menu.Items.Add(AutostartItem);
                menu.Items.Add(new ToolStripSeparator());
                menu.Items.Add("Chiudi tutto (server + tray)", null, (s, e) => ExitApp(true));
                menu.Items.Add("Chiudi solo icona tray", null, (s, e) => ExitApp(false));

                // Scorciatoia globale Alt + Spazio (#43): richiama ULTRON da qualsiasi programma Windows.
                HotkeyWin = new HotkeyWindow(() => OpenAppWindow(BaseUrl, 1440, 920));

                Tray = new NotifyIcon
                {
                    Icon = OfflineIcon,
                    Text = "ULTRON AI",
                    ContextMenuStrip = menu,
                    Visible = true
                };
                Tray.DoubleClick += (s, e) => OpenAppWindow(BaseUrl, 1440, 920);

                PollTimer = new System.Windows.Forms.Timer { Interval = 4000 };
                PollTimer.Tick += (s, e) => PollStatus();
                PollTimer.Start();

                // Avvio automatico in background del server (se non già acceso) + apertura finestra app dedicata.
                ThreadPool.QueueUserWorkItem(_ => BootAndOpen());

                Application.Run();
            }
        }

        static void BootAndOpen()
        {
            bool up = CheckOnline();
            if (!up)
            {
                EnsureOllama();
                StartServer();
                for (int i = 0; i < 40 && !up; i++)
                {
                    Thread.Sleep(350);
                    up = CheckOnline();
                }
            }
            UpdateUiState(up);
            if (AutoOpen)
            {
                OpenAppWindow(BaseUrl, 1440, 920);
            }
        }

        static void EnsureOllama()
        {
            try
            {
                var req = (HttpWebRequest)WebRequest.Create("http://127.0.0.1:11434/api/tags");
                req.Timeout = 800;
                using (var res = (HttpWebResponse)req.GetResponse())
                    if ((int)res.StatusCode == 200) return;
            }
            catch { }

            string localApp = Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData);
            string ollama = Path.Combine(localApp, "Programs", "Ollama", "ollama.exe");
            if (!File.Exists(ollama)) ollama = "ollama";
            try
            {
                Process.Start(new ProcessStartInfo(ollama, "serve")
                {
                    UseShellExecute = false,
                    CreateNoWindow = true,
                    WindowStyle = ProcessWindowStyle.Hidden
                });
            }
            catch { }
        }

        static void StartServer()
        {
            lock (ProcLock)
            {
                if (ServerProc != null && !ServerProc.HasExited) return;
                string serverJs = Path.Combine(ProjectRoot, "server.js");
                if (!File.Exists(serverJs)) return;
                try
                {
                    var psi = new ProcessStartInfo("node", "server.js")
                    {
                        WorkingDirectory = ProjectRoot,
                        UseShellExecute = false,
                        CreateNoWindow = true,
                        WindowStyle = ProcessWindowStyle.Hidden,
                        RedirectStandardOutput = true,
                        RedirectStandardError = true
                    };
                    var p = Process.Start(psi);
                    ServerProc = p;
                    string outLog = Path.Combine(ProjectRoot, "server-out.log");
                    string errLog = Path.Combine(ProjectRoot, "server-err.log");
                    PumpStream(p.StandardOutput, outLog);
                    PumpStream(p.StandardError, errLog);
                }
                catch { }
            }
        }

        static void PumpStream(StreamReader reader, string file)
        {
            ThreadPool.QueueUserWorkItem(_ =>
            {
                try
                {
                    using (var sw = new StreamWriter(file, false))
                    {
                        sw.AutoFlush = true;
                        string line;
                        while ((line = reader.ReadLine()) != null)
                        {
                            sw.WriteLine(line);
                        }
                    }
                }
                catch { }
            });
        }

        static int PortOfUrl()
        {
            try { return new Uri(BaseUrl).Port; } catch { return 7777; }
        }

        static void StopServer()
        {
            lock (ProcLock)
            {
                if (ServerProc != null)
                {
                    try
                    {
                        if (!ServerProc.HasExited)
                        {
                            var tk = Process.Start(new ProcessStartInfo("taskkill", "/PID " + ServerProc.Id + " /T /F")
                            {
                                UseShellExecute = false,
                                CreateNoWindow = true
                            });
                            if (tk != null) tk.WaitForExit(3000);
                        }
                    }
                    catch { }
                    try { ServerProc.Dispose(); } catch { }
                    ServerProc = null;
                }
            }
            // Se un vecchio server era stato avviato prima della tray, ferma anche il processo in ascolto sulla porta.
            try
            {
                int port = PortOfUrl();
                string cmd = "Get-NetTCPConnection -LocalPort " + port + " -State Listen -ErrorAction SilentlyContinue | Select-Object -ExpandProperty OwningProcess -Unique | ForEach-Object { Stop-Process -Id $_ -Force -ErrorAction SilentlyContinue }";
                var ps = Process.Start(new ProcessStartInfo("powershell", "-NoProfile -Command \"" + cmd + "\"")
                {
                    UseShellExecute = false,
                    CreateNoWindow = true
                });
                if (ps != null) ps.WaitForExit(4000);
            }
            catch { }
            UpdateUiState(false);
        }

        static void ToggleServer()
        {
            ThreadPool.QueueUserWorkItem(_ =>
            {
                if (ServerOnline) StopServer();
                else
                {
                    EnsureOllama();
                    StartServer();
                    for (int i = 0; i < 30; i++)
                    {
                        Thread.Sleep(350);
                        if (CheckOnline()) break;
                    }
                    UpdateUiState(CheckOnline());
                }
            });
        }

        static void RestartServer()
        {
            ThreadPool.QueueUserWorkItem(_ =>
            {
                StopServer();
                Thread.Sleep(400);
                StartServer();
                for (int i = 0; i < 30; i++)
                {
                    Thread.Sleep(350);
                    if (CheckOnline()) break;
                }
                UpdateUiState(CheckOnline());
            });
        }

        static string FindBrowser()
        {
            string pf = Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles);
            string pf86 = Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86);
            string local = Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData);
            string[] candidates = new[]
            {
                Path.Combine(pf, "Google", "Chrome", "Application", "chrome.exe"),
                Path.Combine(pf86, "Google", "Chrome", "Application", "chrome.exe"),
                Path.Combine(local, "Google", "Chrome", "Application", "chrome.exe"),
                Path.Combine(pf86, "Microsoft", "Edge", "Application", "msedge.exe"),
                Path.Combine(pf, "Microsoft", "Edge", "Application", "msedge.exe")
            };
            foreach (var c in candidates)
                if (!string.IsNullOrEmpty(c) && File.Exists(c)) return c;
            return null;
        }

        static void OpenAppWindow(string url, int w, int h)
        {
            try
            {
                string browser = FindBrowser();
                if (!string.IsNullOrEmpty(browser))
                {
                    Process.Start(new ProcessStartInfo(browser, string.Format("--app={0} --window-size={1},{2}", url, w, h))
                    {
                        UseShellExecute = false
                    });
                }
                else
                {
                    Process.Start(new ProcessStartInfo(url) { UseShellExecute = true });
                }
            }
            catch { }
        }

        static bool CheckOnline()
        {
            try
            {
                var req = (HttpWebRequest)WebRequest.Create(BaseUrl + "/api/whoami");
                req.Timeout = 1400;
                using (var res = (HttpWebResponse)req.GetResponse())
                    return ((int)res.StatusCode == 200);
            }
            catch { return false; }
        }

        static void PollStatus()
        {
            ThreadPool.QueueUserWorkItem(_ => UpdateUiState(CheckOnline()));
        }

        static void UpdateUiState(bool online)
        {
            ServerOnline = online;
            try
            {
                if (Tray != null && Tray.ContextMenuStrip != null && !Tray.ContextMenuStrip.IsDisposed)
                {
                    Tray.ContextMenuStrip.BeginInvoke((Action)(() =>
                    {
                        Tray.Icon = online ? OnlineIcon : OfflineIcon;
                        Tray.Text = online ? "ULTRON · Online (doppio clic per aprire)" : "ULTRON · Offline";
                        StatusItem.Text = online ? "● ULTRON Online (" + BaseUrl + ")" : "○ ULTRON Offline";
                        StartStopItem.Text = online ? "Ferma server ULTRON" : "Avvia server ULTRON";
                    }));
                }
            }
            catch { }
        }

        static Bitmap DrawReactorBitmap(int size, Color outer, Color core)
        {
            var bmp = new Bitmap(size, size);
            using (var g = Graphics.FromImage(bmp))
            {
                g.SmoothingMode = SmoothingMode.AntiAlias;
                g.Clear(Color.Transparent);
                float s = size;
                using (var bg = new SolidBrush(Color.FromArgb(245, 9, 13, 20)))
                    g.FillEllipse(bg, s * 0.04f, s * 0.04f, s * 0.92f, s * 0.92f);
                using (var pen = new Pen(outer, Math.Max(2f, s * 0.095f)))
                    g.DrawEllipse(pen, s * 0.13f, s * 0.13f, s * 0.74f, s * 0.74f);
                using (var innerPen = new Pen(Color.FromArgb(210, core), Math.Max(1.4f, s * 0.055f)))
                    g.DrawEllipse(innerPen, s * 0.28f, s * 0.28f, s * 0.44f, s * 0.44f);
                using (var dot = new SolidBrush(core))
                    g.FillEllipse(dot, s * 0.38f, s * 0.38f, s * 0.24f, s * 0.24f);
            }
            return bmp;
        }

        static Icon LoadCustomIcon(string path)
        {
            try
            {
                if (File.Exists(path)) return new Icon(path, 32, 32);
            }
            catch { }
            return null;
        }

        static Icon BuildReactorIcon(Color outer, Color core)
        {
            using (var bmp = DrawReactorBitmap(32, outer, core))
            {
                IntPtr hIcon = bmp.GetHicon();
                try { return (Icon)Icon.FromHandle(hIcon).Clone(); }
                finally { DestroyIcon(hIcon); }
            }
        }

        // Scrive un file .ico valido (PNG-in-ICO 64x64) per il collegamento Desktop di Windows.
        static void ExportIcoFile(string path)
        {
            using (var bmp = DrawReactorBitmap(64, Color.FromArgb(255, 45, 45), Color.FromArgb(94, 242, 255)))
            using (var pngMs = new MemoryStream())
            {
                bmp.Save(pngMs, System.Drawing.Imaging.ImageFormat.Png);
                byte[] png = pngMs.ToArray();
                using (var fs = File.Create(path))
                using (var bw = new BinaryWriter(fs))
                {
                    bw.Write((short)0);      // reserved
                    bw.Write((short)1);      // type: ICO
                    bw.Write((short)1);      // image count
                    bw.Write((byte)64);      // width
                    bw.Write((byte)64);      // height
                    bw.Write((byte)0);       // colors
                    bw.Write((byte)0);       // reserved
                    bw.Write((short)1);      // planes
                    bw.Write((short)32);     // bpp
                    bw.Write(png.Length);    // bytes
                    bw.Write(22);            // offset (6 + 16)
                    bw.Write(png);
                }
            }
        }

        static bool IsAutostartEnabled()
        {
            try
            {
                using (var key = Registry.CurrentUser.OpenSubKey(RunRegPath, false))
                    return key != null && key.GetValue(RunRegName) != null;
            }
            catch { return false; }
        }

        static void ToggleAutostart()
        {
            try
            {
                using (var key = Registry.CurrentUser.OpenSubKey(RunRegPath, true))
                {
                    if (key == null) return;
                    if (IsAutostartEnabled())
                    {
                        key.DeleteValue(RunRegName, false);
                        AutostartItem.Checked = false;
                    }
                    else
                    {
                        string exe = Process.GetCurrentProcess().MainModule.FileName;
                        key.SetValue(RunRegName, string.Format("\"{0}\" {1} --root \"{2}\" --no-open", exe, BaseUrl, ProjectRoot));
                        AutostartItem.Checked = true;
                    }
                }
            }
            catch { }
        }

        static void ExitApp(bool stopServer)
        {
            try { if (HotkeyWin != null) HotkeyWin.Dispose(); } catch { }
            try { PollTimer.Stop(); } catch { }
            if (stopServer) StopServer();
            try { Tray.Visible = false; Tray.Dispose(); } catch { }
            try { OnlineIcon.Dispose(); OfflineIcon.Dispose(); } catch { }
            Application.Exit();
        }
    }
}
