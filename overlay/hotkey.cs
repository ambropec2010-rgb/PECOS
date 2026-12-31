// Helper per la scorciatoia globale dell overlay skill di ULTRON, stile Game Bar di Xbox.
// Registra Ctrl+Alt+S (se occupato prova Ctrl+Alt+Spazio e Ctrl+Alt+K): a ogni pressione
// mostra/nasconde la finestra dell overlay, la porta in primo piano e la tiene sopra le altre.
// Apre anche un riquadro centrato in alto. Nessun input verso altri programmi, nessun accesso di rete.
using System;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading;
using System.Windows.Forms;

static class Program
{
    [DllImport("user32.dll")] static extern bool RegisterHotKey(IntPtr hWnd, int id, uint fsModifiers, uint vk);
    [DllImport("user32.dll")] static extern bool UnregisterHotKey(IntPtr hWnd, int id);
    [DllImport("user32.dll")] static extern bool ShowWindow(IntPtr hWnd, int nCmdShow);
    [DllImport("user32.dll")] static extern bool SetForegroundWindow(IntPtr hWnd);
    [DllImport("user32.dll")] static extern bool IsWindow(IntPtr hWnd);
    [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr hWnd);
    [DllImport("user32.dll")] static extern bool SetWindowPos(IntPtr hWnd, IntPtr after, int X, int Y, int cx, int cy, uint flags);
    [DllImport("user32.dll")] static extern IntPtr GetForegroundWindow();
    [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern int GetWindowText(IntPtr hWnd, StringBuilder text, int count);
    [DllImport("user32.dll")] static extern bool EnumWindows(EnumWindowsProc cb, IntPtr lParam);
    delegate bool EnumWindowsProc(IntPtr hWnd, IntPtr lParam);

    const int WM_HOTKEY = 0x0312;
    const uint MOD_ALT = 0x0001, MOD_CONTROL = 0x0002, MOD_NOREPEAT = 0x4000;
    const int SW_HIDE = 0, SW_SHOW = 5;
    static readonly IntPtr HWND_TOPMOST = new IntPtr(-1);
    const uint SWP_SHOWWINDOW = 0x0040;
    const string TITLE = "ULTRON \u00b7 Skill";

    static string url;
    static Form form;
    static int hotkeyId = 0;
    static string hotkeyLabel = "";

    static IntPtr FindOverlay()
    {
        IntPtr found = IntPtr.Zero;
        EnumWindows((h, l) =>
        {
            if (!IsWindow(h)) return true;
            var sb = new StringBuilder(256);
            GetWindowText(h, sb, sb.Capacity);
            if (sb.ToString() == TITLE) { found = h; return false; }
            return true;
        }, IntPtr.Zero);
        return found;
    }

    static void Place(IntPtr h)
    {
        Rectangle wa = Screen.PrimaryScreen.WorkingArea;
        int w = Math.Min(1060, Math.Max(720, wa.Width - 80));
        int hh = Math.Min(680, Math.Max(460, wa.Height - 120));
        int x = wa.Left + (wa.Width - w) / 2;
        int y = wa.Top + Math.Max(20, (wa.Height - hh) / 3);
        SetWindowPos(h, HWND_TOPMOST, x, y, w, hh, SWP_SHOWWINDOW);
        ShowWindow(h, SW_SHOW);
        SetForegroundWindow(h);
    }

    static void Open()
    {
        string[] browsers = {
            @"C:\Program Files\Google\Chrome\Application\chrome.exe",
            @"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe",
            @"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
            @"C:\Program Files\Microsoft\Edge\Application\msedge.exe"
        };
        foreach (var b in browsers)
        {
            if (File.Exists(b))
            {
                try
                {
                    var psi = new ProcessStartInfo { FileName = b, Arguments = "--app=" + url + " --window-size=1060,680", UseShellExecute = false };
                    Process.Start(psi);
                    return;
                }
                catch { }
            }
        }
        try { Process.Start(url); } catch { }
    }

    static void Toggle()
    {
        IntPtr h = FindOverlay();
        if (h != IntPtr.Zero)
        {
            bool visible = IsWindowVisible(h);
            if (visible && GetForegroundWindow() == h) { ShowWindow(h, SW_HIDE); return; }
            Place(h);
            return;
        }
        Open();
        // Aspetta che il browser apra la finestra, poi mettila in alto al centro.
        for (int i = 0; i < 40; i++)
        {
            Thread.Sleep(250);
            h = FindOverlay();
            if (h != IntPtr.Zero) { Place(h); return; }
        }
    }

    [STAThread]
    static void Main(string[] args)
    {
        int port = 7777;
        if (args.Length > 0) int.TryParse(args[0], out port);
        url = "http://127.0.0.1:" + port + "/overlay.html";

        form = new Form();
        form.ShowInTaskbar = false;
        form.WindowState = FormWindowState.Minimized;
        form.FormBorderStyle = FormBorderStyle.None;
        form.Opacity = 0;
        form.StartPosition = FormStartPosition.Manual;
        form.Location = new Point(-2000, -2000);
        form.Load += (s, e) =>
        {
            // Prova piu' scorciatoie: la prima libera vince.
            uint mods = MOD_CONTROL | MOD_ALT | MOD_NOREPEAT;
            uint[] keys = { 0x53 /* S */, 0x20 /* Spazio */, 0x4B /* K */ };
            string[] labels = { "Ctrl+Alt+S", "Ctrl+Alt+Spazio", "Ctrl+Alt+K" };
            for (int i = 0; i < keys.Length; i++)
            {
                if (RegisterHotKey(form.Handle, i + 1, mods, keys[i]))
                {
                    hotkeyId = i + 1;
                    hotkeyLabel = labels[i];
                    break;
                }
            }
            Console.WriteLine(hotkeyId != 0 ? "HOTKEY READY " + hotkeyLabel : "HOTKEY FAILED");
            Console.Out.Flush();
        };
        Application.AddMessageFilter(new HotkeyFilter());
        Application.ApplicationExit += (s, e) => { try { UnregisterHotKey(form.Handle, hotkeyId); } catch { } };
        Application.Run(form);
    }

    class HotkeyFilter : IMessageFilter
    {
        public bool PreFilterMessage(ref Message m)
        {
            if (m.Msg == WM_HOTKEY && m.WParam.ToInt32() == hotkeyId) { Toggle(); return true; }
            return false;
        }
    }
}
