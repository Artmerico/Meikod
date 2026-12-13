# -*- coding: utf-8 -*-
# Meikam - estudio de camera falsa para OmeTV / lives
# designed by Matheus Americo
#
# Interface no navegador (web/index.html) + motor em Python.
# Saida: camera virtual Unity Capture (registrada como "HD Pro Webcam C920").
# Rode pelo INICIAR.bat. Abre em http://127.0.0.1:8777

import os, sys, json, time, threading, uuid, hashlib, shutil, tempfile, webbrowser, re
import subprocess, ctypes, zipfile

FROZEN = getattr(sys, "frozen", False)                 # rodando como Meikam.exe
HERE = os.path.dirname(os.path.abspath(sys.executable if FROZEN else __file__))
RES = getattr(sys, "_MEIPASS", HERE)                   # arquivos do programa (web, modelo, dlls)
DATA = os.path.join(os.environ.get("APPDATA") or os.path.expanduser("~"), "Meikam") if FROZEN else HERE   # cena e midias do usuario
MIDIA = os.path.join(DATA, "midia")
SCENE = os.path.join(DATA, "cena.json")
PORT = 8777
SITE_URL = "https://artmerico.github.io/Meikod/#meikam"
VCAM_NAME = "HD Pro Webcam C920"
os.makedirs(MIDIA, exist_ok=True)

def need(mod):
    try:
        return __import__(mod)
    except Exception:
        print("\n[ERRO] Falta a biblioteca '%s'. Rode o INSTALAR.bat primeiro.\n" % mod)
        input("Enter para fechar...")
        sys.exit(1)

need("cv2"); need("numpy"); need("flask"); need("pyvirtualcam")
import numpy as np
import cv2
import pyvirtualcam
from flask import Flask, request, jsonify, send_from_directory, Response, send_file

try:
    import keyboard as kb
    HAVE_KB = True
except Exception:
    HAVE_KB = False

VERSION = "1.22.0"
VIDEO_EXT = (".mp4", ".mov", ".webm", ".avi", ".mkv", ".m4v")

# ---------------- arquivos (aceitam acento no caminho) --------------------------
def imread_unicode(path):
    try:
        return cv2.imdecode(np.fromfile(path, dtype=np.uint8), cv2.IMREAD_UNCHANGED)
    except Exception:
        return None

def ascii_media(path):
    # OpenCV nao abre video com acento no caminho -> copia para pasta sem acento
    try:
        path.encode("ascii"); return path
    except Exception:
        pass
    d = os.path.join(os.environ.get("PUBLIC") or tempfile.gettempdir(), "Meikam_media")
    try:
        os.makedirs(d, exist_ok=True)
        dst = os.path.join(d, hashlib.md5(path.encode("utf-8")).hexdigest() + os.path.splitext(path)[1])
        if not os.path.exists(dst) or os.path.getsize(dst) != os.path.getsize(path):
            shutil.copy2(path, dst)
        return dst
    except Exception:
        return path

# ---------------- Windows: admin e liga/desliga da webcam real ------------------
def is_admin():
    try:
        return bool(ctypes.windll.shell32.IsUserAnAdmin())
    except Exception:
        return False

def ps(cmd, timeout=40):
    full = "[Console]::OutputEncoding=[Text.Encoding]::UTF8; " + cmd
    try:
        r = subprocess.run(["powershell", "-NoProfile", "-ExecutionPolicy", "Bypass", "-Command", full],
                           capture_output=True, timeout=timeout,
                           creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0))
        return r.returncode, r.stdout.decode("utf-8", "replace"), r.stderr.decode("utf-8", "replace")
    except Exception as e:
        return 1, "", str(e)

def register_vcam():
    # copia as dlls do Unity Capture pra uma pasta fixa e registra com nome de webcam comum
    src = os.path.join(RES, "unitycapture")
    dst = os.path.join(DATA, "unitycapture")
    ok = True
    try:
        os.makedirs(dst, exist_ok=True)
        for dll in ("UnityCaptureFilter32.dll", "UnityCaptureFilter64.dll"):
            a, b = os.path.join(src, dll), os.path.join(dst, dll)
            if not os.path.exists(a):
                continue
            if not os.path.exists(b) or os.path.getsize(a) != os.path.getsize(b):
                shutil.copy2(a, b)
            r = subprocess.run(["regsvr32", "/s", b, "/i:UnityCaptureName=" + VCAM_NAME],
                               creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0), timeout=30)
            ok = ok and r.returncode == 0
    except Exception as e:
        print("[aviso] registro da camera virtual:", e)
        ok = False
    print("[ok] camera virtual registrada como", VCAM_NAME) if ok else None
    return ok

def pnp_cams():
    code, out, err = ps("Get-PnpDevice -Class Camera,Image -ErrorAction SilentlyContinue | "
                        "Select-Object FriendlyName,InstanceId,Status | ConvertTo-Json -Compress")
    try:
        d = json.loads(out) if out.strip() else []
    except Exception:
        return []
    if isinstance(d, dict):
        d = [d]
    return [x for x in d if x.get("InstanceId") and x.get("Status") in ("OK", "Error")]

# ---------------- achar a webcam certa pelo NOME (a posicao 0/1/2 muda) ---------
VIRTUAL_HINTS = ("virtual", "unity", "obs", "droidcam", "snap camera", "xsplit", "manycam", "nvidia broadcast", "camo")

def _dshow_enum():
    # lista os aparelhos de video do DirectShow (mesma ordem dos numeros do OpenCV)
    import comtypes
    from comtypes import GUID, COMMETHOD, HRESULT, IUnknown, IPersist
    from comtypes.persist import IPropertyBag
    from ctypes import POINTER, c_ulong, c_int
    comtypes.CoInitialize()
    try:
        class IPersistStream(IPersist):
            _iid_ = GUID("{00000109-0000-0000-C000-000000000046}")
            _methods_ = [COMMETHOD([], HRESULT, "IsDirty"),
                         COMMETHOD([], HRESULT, "Load", (["in"], POINTER(IUnknown), "pstm")),
                         COMMETHOD([], HRESULT, "Save", (["in"], POINTER(IUnknown), "pstm"), (["in"], c_int, "fClearDirty")),
                         COMMETHOD([], HRESULT, "GetSizeMax", (["out"], POINTER(c_ulong * 2), "pcbSize"))]
        class IMoniker(IPersistStream):
            _iid_ = GUID("{0000000F-0000-0000-C000-000000000046}")
        IMoniker._methods_ = [
            COMMETHOD([], HRESULT, "BindToObject", (["in"], POINTER(IUnknown), "pbc"), (["in"], POINTER(IMoniker), "pmkToLeft"),
                      (["in"], POINTER(GUID), "riid"), (["out"], POINTER(POINTER(IUnknown)), "ppv")),
            COMMETHOD([], HRESULT, "BindToStorage", (["in"], POINTER(IUnknown), "pbc"), (["in"], POINTER(IMoniker), "pmkToLeft"),
                      (["in"], POINTER(GUID), "riid"), (["out"], POINTER(POINTER(IUnknown)), "ppv"))]
        class IEnumMoniker(IUnknown):
            _iid_ = GUID("{00000102-0000-0000-C000-000000000046}")
        IEnumMoniker._methods_ = [
            COMMETHOD([], HRESULT, "Next", (["in"], c_ulong, "celt"), (["out"], POINTER(POINTER(IMoniker)), "rgelt"),
                      (["out"], POINTER(c_ulong), "pceltFetched"))]
        class ICreateDevEnum(IUnknown):
            _iid_ = GUID("{29840822-5B84-11D0-BD3B-00A0C911CE86}")
            _methods_ = [COMMETHOD([], HRESULT, "CreateClassEnumerator", (["in"], POINTER(GUID), "clsidDeviceClass"),
                                   (["out"], POINTER(POINTER(IEnumMoniker)), "ppEnumMoniker"), (["in"], c_int, "dwFlags"))]
        dev = comtypes.CoCreateInstance(GUID("{62BE5D10-60EB-11d0-BD3B-00A0C911CE86}"), interface=ICreateDevEnum)
        en = dev.CreateClassEnumerator(GUID("{860BB310-5D01-11D0-BD3B-00A0C911CE86}"), 0)
        names = []
        if not en:
            return names
        while True:
            try:
                mon, n = en.Next(1)
            except Exception:
                break
            if not n or not mon:
                break
            try:
                bag = mon.BindToStorage(None, None, IPropertyBag._iid_).QueryInterface(IPropertyBag)
                names.append(str(bag.Read("FriendlyName", pErrorLog=None)))
                del bag
            except Exception:
                names.append("?")
            del mon
        del en, dev
        return names
    finally:
        pass

_names_cache = [0.0, None]

def dshow_names():
    """nomes das cameras na MESMA ordem que o OpenCV (DirectShow) usa. None se nao der.
    Roda num processo separado: se o Windows der pau nisso, o Meikam nao fecha."""
    if os.name != "nt":
        return None
    if time.time() - _names_cache[0] < 3:
        return _names_cache[1]
    cmd = [sys.executable, "--list-cams"] if FROZEN else [sys.executable, os.path.abspath(__file__), "--list-cams"]
    res = None
    try:
        r = subprocess.run(cmd, capture_output=True, text=True, timeout=15,
                           creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0))
        for line in r.stdout.splitlines():
            if line.startswith("CAMS:"):
                res = json.loads(line[5:])
        if res is None:
            print("[aviso] nao consegui listar os nomes das cameras (codigo %s)" % r.returncode)
    except Exception as e:
        print("[aviso] nao consegui listar os nomes das cameras:", e)
    _names_cache[0], _names_cache[1] = time.time(), res
    return res

def real_cam_indices(names, pnp_names):
    """indices que sao webcams de verdade (nao a nossa camera virtual nem outras virtuais)."""
    if pnp_names:                       # o Windows diz quais aparelhos existem de verdade: so esses
        left, out = list(pnp_names), []
        for i, n in enumerate(names):
            if n in left:
                left.remove(n); out.append(i)
        return out
    out, seen = [], {}
    for i, n in enumerate(names):
        low = n.lower()
        if any(h in low for h in VIRTUAL_HINTS):
            continue
        if n == VCAM_NAME:
            # so e real se o Windows tiver um aparelho com esse nome (ex.: uma Logitech C920 de verdade)
            seen[n] = seen.get(n, 0) + 1
            if seen[n] > pnp_names.count(n):
                continue
        out.append(i)
    return out

def pnp_set(iid, enable):
    verb = "Enable-PnpDevice" if enable else "Disable-PnpDevice"
    q = iid.replace("'", "''")
    code, out, err = ps("%s -InstanceId '%s' -Confirm:$false -ErrorAction Stop" % (verb, q))
    return code == 0, (err or out).strip()[:200]

# ---------------- remover fundo da webcam -------------------------------------
# Modelo de recorte do MediaPipe (Apache 2.0) rodando direto no OpenCV:
# nao depende da versao do mediapipe nem do Python.
MODEL = os.path.join(RES, "models", "selfie_segmentation_landscape.tflite")
_seg = None
def get_seg():
    """devolve f(bgr 256x144) -> mascara float 144x256 (1 = pessoa), ou None"""
    global _seg
    if _seg is not None:
        return _seg or None
    try:
        net = cv2.dnn.readNetFromTFLite(MODEL)
        def f(small):
            net.setInput(cv2.dnn.blobFromImage(cv2.cvtColor(small, cv2.COLOR_BGR2RGB), 1 / 255.0, (256, 144)))
            return np.squeeze(net.forward()).astype(np.float32)
        f(np.zeros((144, 256, 3), np.uint8))
        _seg = f
        print("[ok] recorte de fundo pronto")
    except Exception as e:
        print("[aviso] recorte pelo OpenCV falhou (%s), tentando mediapipe..." % e)
        try:
            import mediapipe as mp
            ss = mp.solutions.selfie_segmentation.SelfieSegmentation(model_selection=1)
            _seg = lambda small: ss.process(cv2.cvtColor(small, cv2.COLOR_BGR2RGB)).segmentation_mask.astype(np.float32)
        except Exception as e2:
            print("[aviso] sem recorte de fundo: a webcam aparece inteira.", e2)
            _seg = False
    return _seg or None

# ---------------- recorte bom: RVM (Robust Video Matting, PeterL1n, GPL-3.0) ----
# recorta a pessoa com borda limpa e sem tremer (usa os quadros anteriores). Placa de video pelo DirectML; sem ela, processador.
RVM_MODEL = os.path.join(RES, "models", "rvm_mobilenetv3_fp32.onnx")
SIZES = ((1280, 720, 0.375), (960, 540, 0.4), (640, 360, 0.5))

class RVM:
    def __init__(self, sess, gpu):
        self.s, self.gpu = sess, gpu
        self.lv = 0 if gpu else 1            # nivel de resolucao (cai sozinho se ficar lento)
        self.rec = None; self.last = 0.0; self.avg = 0.0; self.n = 0
    def name(self):
        w, h, _ = SIZES[self.lv]
        return "%s %dx%d" % ("placa de video" if self.gpu else "processador", w, h)
    def __call__(self, fr):
        w, h, ds = SIZES[self.lv]
        now = time.time()
        if self.rec is None or now - self.last > 1.0:
            self.rec = [np.zeros((1, 1, 1, 1), np.float32)] * 4
        self.last = now
        x = cv2.cvtColor(cv2.resize(fr, (w, h), interpolation=cv2.INTER_AREA), cv2.COLOR_BGR2RGB)
        x = x.transpose(2, 0, 1)[None].astype(np.float32) * (1 / 255.0)
        o = self.s.run(None, {"src": x, "r1i": self.rec[0], "r2i": self.rec[1], "r3i": self.rec[2], "r4i": self.rec[3],
                              "downsample_ratio": np.array([ds], np.float32)})
        self.rec = o[2:]
        dt = time.time() - now
        self.avg = dt if self.n == 0 else self.avg * 0.9 + dt * 0.1
        self.n += 1
        if self.n > 30 and self.avg > 0.09 and self.lv < len(SIZES) - 1:   # lento (< ~11 recortes/s): diminui
            self.lv += 1; self.rec = None; self.n = 0
            print("[recorte] ficou lento, usando", self.name())
        return o[1][0, 0]

_rvm = None
def get_rvm():
    global _rvm
    if _rvm is not None:
        return _rvm or None
    _rvm = False
    if not os.path.exists(RVM_MODEL):
        return None
    try:
        import onnxruntime as ort
    except Exception as e:
        print("[aviso] recorte bom indisponivel (onnxruntime):", e)
        return None
    av = ort.get_available_providers()
    for prov in ((["DmlExecutionProvider", "CPUExecutionProvider"],) if "DmlExecutionProvider" in av else ()) + (["CPUExecutionProvider"],):
        try:
            so = ort.SessionOptions()
            if prov[0] == "DmlExecutionProvider":
                so.enable_mem_pattern = False
                so.execution_mode = ort.ExecutionMode.ORT_SEQUENTIAL
            sess = ort.InferenceSession(RVM_MODEL, so, providers=prov)
            r = RVM(sess, prov[0] == "DmlExecutionProvider")
            r(np.zeros((360, 640, 3), np.uint8)); r.rec = None; r.n = 0
            _rvm = r
            print("[ok] recorte bom pronto (%s)" % r.name())
            return r
        except Exception as e:
            print("[aviso] recorte bom (%s) falhou: %s" % (prov[0], str(e)[:150]))
    return None

# ---------------- player de video (thread propria: nunca trava a camera) --------
class LoopCap:
    """video no lugar da webcam (pra testar a cena com um trecho da live): toca em loop na velocidade certa"""
    def __init__(self, path):
        self.path = path
        self.c = cv2.VideoCapture(path)
        f = self.c.get(cv2.CAP_PROP_FPS) or 30.0
        self.dt = 1.0 / (f if 5 <= f <= 120 else 30.0)
        self.t = time.time()
    def isOpened(self):
        return self.c.isOpened()
    def get(self, prop):
        return self.c.get(prop)
    def set(self, *a):
        return False
    def read(self):
        now = time.time()
        if self.t > now:
            time.sleep(self.t - now)
        self.t = max(self.t + self.dt, time.time() - 0.5)
        ok, fr = self.c.read()
        if not ok:
            self.c.set(cv2.CAP_PROP_POS_FRAMES, 0)
            ok, fr = self.c.read()
        return ok, fr
    def release(self):
        try:
            self.c.release()
        except Exception:
            pass

class VideoPlayer:
    def __init__(self, path, loop, playing):
        self.path = path
        self.loop = loop
        self.playing = playing
        self.frame = None
        self.n = 0
        self.thumb = None
        self.w = self.h = None
        self.ended = False
        self.pos = 0.0              # segundos tocados
        self.dur = 0.0              # duracao do video
        self.rn = 0                 # quantas vezes ja voltou ao inicio (restart concluido)
        self._restart = False
        self._stop = False
        self._seek = None           # ir pra este segundo (editar mascara animada)
        self.hold = False           # pausado pra editar (independe de visivel)
        self.post = None            # recorte de fundo verde (roda nesta linha, a camera nao espera)
        self.raw = None             # quadro original
        self.fa = (None, None)      # (imagem, alpha) prontos pra desenhar
        self.rekey = False          # mudou o ajuste do fundo verde: refaz o quadro atual
        # video com transparencia "empacotada": imagem em cima, alpha (preto e branco) embaixo
        self.apack = str(path or "").lower().endswith((".alpha.mp4", ".alpha.mov", ".alpha.mkv"))
        # paradas: ir ate um momento do video (pra frente ou pra tras), em camera lenta, e ficar parado la
        self._goto = None
        self.goal = None            # quadro alvo (float) enquanto anda ate a parada
        self.rate = 1.0
        self.gp = 0.0               # posicao atual em quadros (float)
        self.parked = False         # chegou na parada: fica parado
        self.done_hide = False      # parada "esconder" terminou: o motor some com a camada
        self.goal_hide = False
        self.cache = {}             # quadros ja decodificados (comprimidos) pra voltar pra tras e camera lenta
        self.cache_on = False
        threading.Thread(target=self._run, daemon=True).start()

    def goto(self, t, rate=0.5, from_start=False, hide=False):
        self._goto = (float(t), max(0.05, min(float(rate), 4.0)), bool(from_start), bool(hide))

    def _proc(self, fr):
        """quadro decodificado -> (imagem, alpha)"""
        a = None
        if self.apack:
            h = fr.shape[0] // 2
            a = np.ascontiguousarray(fr[h:2 * h, :, 1])
            fr = np.ascontiguousarray(fr[:h])
        self.raw = fr
        if self.post is not None:
            try:
                fr, a2 = self.post(fr)
                a = a2 if a is None or a2 is None else np.minimum(a, a2)
            except Exception as e:
                print("[aviso] fundo verde:", e)
        return fr, a

    def _show(self, fr, a):
        if self.w is None or (self.h, self.w) != fr.shape[:2]:
            self.h, self.w = fr.shape[:2]
        self.fa = (fr, a)
        self.frame = fr

    def _out(self, fr, idx=None):
        fr, a = self._proc(fr)
        if self.thumb is None or (self.apack and self.thumb.shape[:2] != fr.shape[:2]):
            self.thumb = fr
        if self.cache_on and idx is not None:
            self._store(idx, fr, a)
        self._show(fr, a)

    def _store(self, idx, fr, a):
        try:
            c = cv2.imencode(".jpg", fr, [cv2.IMWRITE_JPEG_QUALITY, 93])[1]
            m = cv2.imencode(".png", a, [cv2.IMWRITE_PNG_COMPRESSION, 1])[1] if a is not None else None
            self.cache[idx] = (c, m)
        except Exception:
            pass

    def _load(self, idx):
        e = self.cache.get(idx)
        if e is None:
            return None
        fr = cv2.imdecode(e[0], cv2.IMREAD_COLOR)
        a = cv2.imdecode(e[1], cv2.IMREAD_GRAYSCALE) if e[1] is not None else None
        return fr, a

    def seek(self, t):
        self.ended = False
        self._seek = max(0.0, float(t))

    def restart(self):
        self.ended = False
        self.parked = False; self.goal = None
        self._restart = True

    def stop(self):
        self._stop = True

    def _run(self):
        cap = cv2.VideoCapture(ascii_media(self.path))
        if not cap.isOpened():
            print("[aviso] nao abri o video:", self.path)
            return
        fps = cap.get(cv2.CAP_PROP_FPS) or 24.0
        if fps < 1 or fps > 240:
            fps = 24.0
        tot = int(cap.get(cv2.CAP_PROP_FRAME_COUNT) or 0)
        self.dur = tot / fps if tot > 0 else 0.0
        ok, fr = cap.read()
        if ok:
            self._out(fr, 0)
        idx = 1 if ok else 0
        t0 = time.time()
        last = time.time()
        while not self._stop:
            if self.rekey and self.raw is not None:
                self.rekey = False
                self.cache = {}                          # ajuste mudou: quadros guardados nao valem mais
                if self.goal is None and not self.parked:
                    self._show(*self._proc(self.raw)); self.n += 1
                else:
                    self._seek = self.gp / fps; self.parked = True; self.goal = None
            if self._goto is not None:
                t, rate, fs, hide = self._goto
                self._goto = None
                self.cache_on = True
                if fs:
                    cap.set(cv2.CAP_PROP_POS_FRAMES, 0)
                    ok, fr = cap.read()
                    if ok:
                        self._out(fr, 0); self.n += 1
                    idx = 1; self.gp = 0.0
                elif self.goal is None and not self.parked:
                    self.gp = float(max(idx - 1, 0))
                last_f = max((tot or idx) - 1, 0)
                self.goal = min(max(t * fps, 0.0), float(last_f))
                self.rate = rate; self.goal_hide = hide
                self.parked = False; self.ended = False; self.done_hide = False
                last = time.time()
                continue
            if self.goal is not None:                    # andando ate a parada
                now = time.time(); dt = min(now - last, 0.1); last = now
                step = self.rate * fps * dt
                g = self.goal
                self.gp = min(g, self.gp + step) if self.gp < g else max(g, self.gp - step)
                i0 = int(self.gp); w = self.gp - i0
                i1 = i0 + 1 if w > 0.01 else i0
                while idx <= i1:                         # decodifica o que falta (sempre pra frente)
                    ok, fr = cap.read()
                    if not ok:
                        break
                    self._store(idx, *self._proc(fr)); idx += 1
                A = self._load(i0)
                if A is None:                            # ainda nao guardado (ex.: voltar pra tras sem ter passado): busca
                    cap.set(cv2.CAP_PROP_POS_FRAMES, i0)
                    ok, fr = cap.read()
                    if ok:
                        self._store(i0, *self._proc(fr)); idx = i0 + 1
                    A = self._load(i0)
                if A is not None:
                    B = self._load(i1) if i1 != i0 else None
                    if B is not None and self.rate < 0.99 and B[0].shape == A[0].shape:   # camera lenta macia: mistura os quadros
                        fr = cv2.addWeighted(A[0], 1 - w, B[0], w, 0)
                        a = cv2.addWeighted(A[1], 1 - w, B[1], w, 0) if A[1] is not None and B[1] is not None else A[1]
                        self._show(fr, a)
                    else:
                        self._show(*A)
                    self.n += 1
                self.pos = self.gp / fps
                if self.gp == g:
                    self.goal = None; self.parked = True
                    if self.goal_hide:
                        self.done_hide = True
                time.sleep(1 / 60.0)
                continue
            if self._seek is not None:
                t = min(self._seek, max(0.0, self.dur - 1.0 / fps)) if self.dur else self._seek
                self._seek = None
                fi = int(round(t * fps))
                A = self._load(fi) if self.cache_on else None
                if A is not None:
                    self._show(*A); self.n += 1
                    cap.set(cv2.CAP_PROP_POS_FRAMES, fi + 1)
                else:
                    cap.set(cv2.CAP_PROP_POS_FRAMES, fi)
                    ok, fr = cap.read()
                    if ok:
                        self._out(fr, fi); self.n += 1
                idx = fi + 1
                self.pos = t; self.gp = float(fi)
                t0 = time.time() - idx / fps
                continue
            if self._restart:
                self._restart = False
                cap.set(cv2.CAP_PROP_POS_FRAMES, 0)
                ok, fr = cap.read()
                if ok:
                    self._out(fr, 0); self.n += 1
                idx = 1
                self.pos = idx / fps
                t0 = time.time()
                self.ended = False
                self.rn += 1
                continue
            if not self.playing or self.ended or self.hold or self.parked:
                t0 = time.time() - idx / fps          # pausa sem perder a posicao
                time.sleep(0.02)
                continue
            target = int((time.time() - t0) * fps)
            if idx >= target:
                time.sleep(0.004)
                continue
            skip = target - idx - 1
            while skip > 0 and cap.grab():            # atrasou: pula frames sem decodificar
                idx += 1; skip -= 1
            ok, fr = cap.read()
            if not ok:
                if self.loop:
                    self._restart = True
                else:
                    self.ended = True
                continue
            self._out(fr, idx)
            idx += 1
            self.pos = idx / fps
            self.n += 1
        cap.release()

# ---------------- camada --------------------------------------------------------
class Layer:
    def __init__(self, kind, name, path=None):
        self.id = uuid.uuid4().hex[:8]
        self.kind = kind            # 'camera' | 'image' | 'video'
        self.name = name
        self.path = path
        self.x = 0.0                # centro, -0.5..0.5 da tela
        self.y = 0.0
        self.scale = 1.0
        self.loop = False
        self.trigger = "always"     # 'always' | 'hotkey'
        self.hotkey = ""
        self.remove_bg = (kind == "camera")
        self.visible = True
        self.fin = 0.0              # fade de entrada (s)
        self.fout = 0.0             # fade de saida (s)
        self.alpha = 100            # transparencia: 0..100 (100 = solida)
        self.flip = False           # espelhar na horizontal (reflexo)
        self.fit = "fit"            # encaixe na tela: fit (caber) | fill (preencher) | stretch (esticar) | ext (caber e completar as bordas)
        self.freeze = 0.0           # video na tecla: fica no 1o quadro parado por estes segundos antes de tocar
        self.vol = 100              # volume do som do video (0..200) quando o som no OmeTV esta ligado
        self._fzt = None            # timer do quadro parado
        self._fcache = (None, None, None, None)
        self._vt = 0.0              # quando ficou visivel
        self._ht = 0.0              # quando sumiu
        self.mask = []              # pontos [u,v] 0..1 dentro da camada
        self.feather = 0            # fade da mascara (px)
        self.mask_inv = False
        self.folder = ""            # pasta na lista de camadas (so organizacao + ligar/desligar tudo)
        self.off = False            # desligada pela pasta: nao aparece nem pela tecla
        self.then = ""              # video de 1 vez: quando acaba, mostra esta camada (id)
        self.delay = 0.0            # tecla: espera estes segundos antes de aparecer
        self.ome_min = 0            # aparece sozinho X min depois de ligar o modo OmeTV (0 = nao)
        self.excl = ""              # grupo de troca: so uma camada do grupo aparece por vez
        self.lib = ""               # id do item da biblioteca de onde veio
        self.mlink = ""             # mascara ligada: camadas com o mesmo mlink usam a mesma mascara
        self.front = False          # "pessoa na frente": copia da webcam so com a pessoa (+ o que nao esta na sala vazia), sempre no topo
        self.follow = ""            # id da webcam que esta copia acompanha (posicao, tamanho, cor)
        self.sens = 50              # sensibilidade da comparacao com a sala vazia (0..100)
        self.showcut = False        # pinta o recorte de rosa pra conferir (nao salva)
        self.rot = 0.0              # rotacao em graus (horario)
        self.ck = False             # tirar fundo verde
        self.ckc = None             # cor do fundo [b,g,r] (None = descobre sozinho)
        self.ckb = 10               # limpar fundo 0..100
        self.ckw = 10               # limpar personagem 0..100
        self.cks = 90               # tirar verde das bordas 0..100
        self.ckch = 0               # encolher (+) / crescer (-) a borda, px
        self.cksf = 1               # suavizar borda, px
        self.ckv = False            # ver o recorte em preto e branco (nao salva)
        self.stops = []             # paradas: [{"k": tecla, "t": segundos, "sp": velocidade}] (t=0 = esconder)
        self.mask_keys = []         # mascara animada: [{"t": segundos do video, "mask": [...]}]
        self.bri = 0                # brilho -100..100
        self.con = 100              # contraste % (50..150)
        self.sat = 100              # saturacao % (0..200)
        self.tmp = 0                # temperatura -100 (frio) .. 100 (quente)
        # runtime
        self.img = None
        self.player = None
        self._fitc = (None, None)
        self._vc = (None, None)
        self._pc = (None, None)
        self._pc = (None, None)
        self._mk = None
        self._mv = None
        self._rc = None
        self._lutk = None
        self._lut = None
        self._segn = -1
        self._sega = None
        self.opaque = False

    def set_visible(self, v):
        v = bool(v)
        if v and not self.visible:
            self._vt = time.time()
        elif not v and self.visible:
            self._ht = time.time()
        self.visible = v

    def cur_mask(self):
        """mascara de agora: animada (entre as chaves, pelo tempo do video) ou a fixa"""
        ks = self.mask_keys
        if not ks or self.kind != "video" or not self.player:
            return self.mask
        t = self.player.pos
        if t <= ks[0]["t"]:
            return ks[0]["mask"]
        if t >= ks[-1]["t"]:
            return ks[-1]["mask"]
        for a, b in zip(ks, ks[1:]):
            if a["t"] <= t <= b["t"]:
                if len(a["mask"]) != len(b["mask"]) or b["t"] <= a["t"]:
                    return a["mask"]
                f = (t - a["t"]) / (b["t"] - a["t"])
                lerp = lambda u, v: [u[0] + (v[0] - u[0]) * f, u[1] + (v[1] - u[1]) * f]
                return [{"p": lerp(x["p"], y["p"]), "i": lerp(x["i"], y["i"]), "o": lerp(x["o"], y["o"])}
                        for x, y in zip(a["mask"], b["mask"])]
        return ks[-1]["mask"]

    def opacity(self, now):
        """opacidade agora (fades). None = nao desenhar."""
        if self.player is not None and self.player.hold:
            return 1.0                                  # editando a mascara: aparece mesmo escondida
        if self.off:
            return None
        if self.visible:
            op = 1.0
            if self.fin > 0 and now - self._vt < self.fin:
                op = max(0.0, (now - self._vt) / self.fin)
            p = self.player
            if self.kind == "video" and not self.loop and p is not None and self.fout > 0 and not (p.parked or p.goal is not None):
                if p.ended:
                    return 0.0                        # ja terminou de sumir
                if p.dur > 0:                         # some aos poucos nos ultimos segundos do video
                    op = min(op, max(0.0, (p.dur - p.pos) / min(self.fout, p.dur)))
            return op
        if self.fout > 0 and self._ht and now - self._ht < self.fout:
            return max(0.0, 1 - (now - self._ht) / self.fout)
        return None

    def setup(self):
        if self.kind == "image" and self.path and self.img is None:
            im = imread_unicode(self.path)
            if im is not None:
                if im.dtype != np.uint8:              # PNG de 16 bits: passa pra 8 bits (senao a transparencia some)
                    im = (im / 257).astype(np.uint8) if im.dtype == np.uint16 else np.clip(im, 0, 255).astype(np.uint8)
                if im.ndim == 2:
                    im = cv2.cvtColor(im, cv2.COLOR_GRAY2BGR)
                if im.shape[2] == 3:
                    im = np.dstack([im, np.full(im.shape[:2], 255, np.uint8)])
                self.img = im
                self.opaque = bool(im[:, :, 3].min() == 255)
        elif self.kind == "video" and self.path and self.player is None:
            self.player = VideoPlayer(self.path, self.loop, self.trigger == "always" and self.visible)
            self.ck_apply()

    def ck_apply(self):
        """liga/desliga o recorte de fundo verde no video e refaz o quadro atual"""
        self._fitc = (None, None); self._pc = (None, None)
        if self.player is not None:
            self.player.post = (lambda fr, ly=self: chroma(fr, ly)) if self.ck else None
            self.player.rekey = True

    def release(self):
        if self.player:
            self.player.stop()
            self.player = None
        self.img = None
        self._fitc = (None, None)
        self._fcache = (None, None, None, None)
        self._vc = (None, None)

    def src_size(self):
        if self.kind == "image" and self.img is not None:
            return self.img.shape[1], self.img.shape[0]
        if self.kind == "video" and self.player and self.player.w:
            return self.player.w, self.player.h
        return None

    def base_size(self, W, H):
        s = self.src_size()
        if self.kind == "camera" or not s:
            return W, H
        if self.fit in ("stretch", "ext"):
            return W, H
        f = max(W / s[0], H / s[1]) if self.fit == "fill" else min(W / s[0], H / s[1])
        return int(s[0] * f), int(s[1] * f)

    def to_dict(self, W, H):
        bw, bh = self.base_size(W, H)
        return {"id": self.id, "kind": self.kind, "name": self.name,
                "x": self.x, "y": self.y, "scale": self.scale, "loop": self.loop,
                "trigger": self.trigger, "hotkey": self.hotkey, "remove_bg": self.remove_bg,
                "visible": self.visible, "mask": self.mask, "feather": self.feather,
                "mask_inv": self.mask_inv, "mask_keys": self.mask_keys, "w": bw, "h": bh,
                "sw": (self.src_size() or (bw, bh))[0], "sh": (self.src_size() or (bw, bh))[1],
                "bri": self.bri, "con": self.con, "sat": self.sat, "tmp": self.tmp,
                "fin": self.fin, "fout": self.fout, "op": self.alpha, "flip": self.flip, "fit": self.fit, "freeze": self.freeze, "vol": self.vol, "excl": self.excl, "folder": self.folder, "off": self.off, "then": self.then, "delay": self.delay, "ome_min": self.ome_min,
                "lib": self.lib, "mlink": self.mlink, "front": self.front, "follow": self.follow, "sens": self.sens, "showcut": self.showcut, "rot": self.rot,
                "stops": self.stops, "ck": self.ck, "ckc": self.ckc, "ckb": self.ckb, "ckw": self.ckw, "cks": self.cks, "ckch": self.ckch, "cksf": self.cksf, "ckv": self.ckv,
                "ended": bool(self.player and self.player.ended),
                "pos": round(self.player.pos, 3) if self.player else 0, "dur": round(self.player.dur, 3) if self.player else 0,
                "hold": bool(self.player and self.player.hold)}

def fit_canvas(mode, img, W, H):
    """imagem (ou alpha) do tamanho exato da tela: 'stretch' estica; 'ext' cabe inteira e completa as bordas espelhando."""
    h, w = img.shape[:2]
    if mode == "stretch":
        return cv2.resize(img, (W, H), interpolation=cv2.INTER_AREA if (W < w or H < h) else cv2.INTER_LINEAR)
    f = min(W / w, H / h)
    nw, nh = max(1, min(W, int(round(w * f)))), max(1, min(H, int(round(h * f))))
    r = cv2.resize(img, (nw, nh), interpolation=cv2.INTER_AREA if f < 1 else cv2.INTER_LINEAR)
    px, py = W - nw, H - nh
    if px <= 0 and py <= 0:
        return r
    l, t = px // 2, py // 2
    pad = [(t, py - t), (l, px - l)] + [(0, 0)] * (r.ndim - 2)
    return np.ascontiguousarray(np.pad(r, pad, mode="reflect"))

def fit_factor(ly, w, h, W, H):
    return max(W / w, H / h) if ly.fit == "fill" else min(W / w, H / h)

def color_key(ly):
    return (ly.bri, ly.con, ly.sat, ly.tmp)

def adjust(ly, img):
    # brilho/contraste/temperatura via LUT (rapido) + saturacao misturando com cinza
    if (ly.bri, ly.con, ly.sat, ly.tmp) == (0, 100, 100, 0):
        return img
    k = (ly.bri, ly.con, ly.tmp)
    if ly._lutk != k:
        x = np.arange(256, dtype=np.float32)
        y = (x - 128) * (ly.con / 100.0) + 128 + ly.bri * 1.28
        t = ly.tmp / 100.0
        b, g, r = y * (1 - 0.18 * t), y * (1 + 0.02 * t), y * (1 + 0.18 * t)
        ly._lut = np.stack([b, g, r], -1).clip(0, 255).astype(np.uint8).reshape(256, 1, 3)
        ly._lutk = k
    out = cv2.LUT(img, ly._lut) if k != (0, 100, 0) else img
    if ly.sat != 100:
        g3 = cv2.cvtColor(cv2.cvtColor(out, cv2.COLOR_BGR2GRAY), cv2.COLOR_GRAY2BGR)
        s = ly.sat / 100.0
        out = cv2.addWeighted(out, s, g3, 1 - s, 0)
    return out

def norm_mask(raw):
    # mascara = lista de vertices {p:[u,v], i:[du,dv], o:[du,dv]} (bezier, coords 0..1 da camada)
    out = []
    for v in raw or []:
        try:
            if isinstance(v, dict):
                p = [float(v["p"][0]), float(v["p"][1])]
                i = [float(v.get("i", [0, 0])[0]), float(v.get("i", [0, 0])[1])]
                o = [float(v.get("o", [0, 0])[0]), float(v.get("o", [0, 0])[1])]
            else:                                   # formato antigo: [u,v]
                p, i, o = [float(v[0]), float(v[1])], [0.0, 0.0], [0.0, 0.0]
            out.append({"p": p, "i": i, "o": o})
        except Exception:
            pass
    return out

def norm_keys(raw):
    out = []
    for k in raw or []:
        try:
            m = norm_mask(k.get("mask"))
            if len(m) > 1:
                out.append({"t": max(0.0, float(k["t"])), "mask": m})
        except Exception:
            pass
    out.sort(key=lambda k: k["t"])
    return out

def mask_poly(mask, w, h, steps=28):
    n = len(mask)
    pts = []
    for j in range(n):
        a, b = mask[j], mask[(j + 1) % n]
        P0 = np.array(a["p"]); P1 = P0 + a["o"]; P3 = np.array(b["p"]); P2 = P3 + b["i"]
        straight = not any(a["o"]) and not any(b["i"])
        ts = [0.0] if straight else np.linspace(0, 1, steps, endpoint=False)
        for t in ts:
            q = ((1 - t) ** 3) * P0 + 3 * ((1 - t) ** 2) * t * P1 + 3 * (1 - t) * t * t * P2 + t ** 3 * P3
            pts.append([q[0] * w, q[1] * h])
    return np.array(pts, np.float32)

def media_size(ly):
    """tamanho do arquivo sem carregar a camada inteira"""
    s = ly.src_size()
    if s:
        return s
    try:
        if ly.kind == "image":
            im = cv2.imread(ly.path, cv2.IMREAD_UNCHANGED)
            return (im.shape[1], im.shape[0]) if im is not None else None
        if ly.kind == "video":
            c = cv2.VideoCapture(ly.path); w, h = c.get(cv2.CAP_PROP_FRAME_WIDTH), c.get(cv2.CAP_PROP_FRAME_HEIGHT); c.release()
            return (int(w), int(h)) if w and h else None
    except Exception:
        pass
    return None

def fill_if_fullscreen(ly, old_ar=16 / 9):
    """camada que enchia a tela 16:9 (fundo/quarto/video de tela cheia): passa a PREENCHER o novo formato, sem tarja"""
    if ly.kind == "camera" or ly.fit != "fit" or abs(ly.x) > 0.03 or abs(ly.y) > 0.03 or not (0.9 <= ly.scale <= 1.15):
        return
    sz = media_size(ly)
    if sz and abs(sz[0] / sz[1] - old_ar) < 0.12:
        ly.fit = "fill"; ly.x = ly.y = 0.0; ly.scale = 1.0
        ly._fitc = (None, None); ly._pc = (None, None)

def unfill_fullscreen(ly):
    """desfaz o que a 1.21.0 fez nos fundos de tela cheia"""
    if ly.kind == "camera" or ly.fit != "fill" or ly.x or ly.y or ly.scale != 1.0:
        return
    sz = media_size(ly)
    if sz and abs(sz[0] / sz[1] - 16 / 9) < 0.12:
        ly.fit = "fit"; ly._fitc = (None, None); ly._pc = (None, None)

def layer_to_save(l, W, H):
    d = l.to_dict(W, H)
    for k in ("w", "h", "ended", "sw", "sh", "pos", "dur", "hold", "showcut", "ckv"):
        d.pop(k, None)
    p = l.path
    if p and os.path.abspath(p).startswith(DATA):
        p = os.path.relpath(p, DATA)
    d["path"] = p
    return d

def layer_from(ld, new_id=False):
    p = ld.get("path")
    if p and not os.path.isabs(p):
        p = os.path.join(DATA, p)
    kind = ld.get("kind", "image")
    if kind != "camera" and not (p and os.path.exists(p)):
        return None
    ly = Layer(kind, ld.get("name", ""), p)
    if not new_id:
        ly.id = ld.get("id", ly.id)
    for k in ("x", "y", "scale"):
        setattr(ly, k, float(ld.get(k, getattr(ly, k))))
    for k in ("loop", "remove_bg", "mask_inv"):
        setattr(ly, k, bool(ld.get(k, getattr(ly, k))))
    ly.feather = int(ld.get("feather", 0))
    ly.fin = float(ld.get("fin", 0)); ly.fout = float(ld.get("fout", 0)); ly.alpha = int(ld.get("op", 100)); ly.flip = bool(ld.get("flip", False))
    ly.fit = ld.get("fit", "fit") if ld.get("fit", "fit") in ("fit", "fill", "stretch", "ext") else "fit"
    ly.freeze = max(0.0, min(float(ld.get("freeze", 0) or 0), 10.0))
    ly.vol = max(0, min(int(ld.get("vol", 100) if ld.get("vol") is not None else 100), 200))
    ly.bri = int(ld.get("bri", 0)); ly.con = int(ld.get("con", 100))
    ly.sat = int(ld.get("sat", 100)); ly.tmp = int(ld.get("tmp", 0))
    ly.mask = norm_mask(ld.get("mask", []))
    ly.mask_keys = norm_keys(ld.get("mask_keys", []))
    ly.excl = str(ld.get("excl", ""))[:30]
    ly.folder = str(ld.get("folder", ""))[:40]
    ly.off = bool(ld.get("off", False))
    ly.then = str(ld.get("then", ""))[:16]
    ly.delay = max(0.0, min(float(ld.get("delay", 0) or 0), 30.0))
    ly.ome_min = max(0, min(int(float(ld.get("ome_min", 0) or 0)), 600))
    ly.lib = str(ld.get("lib", ""))[:60]
    ly.mlink = str(ld.get("mlink", ""))[:40]
    ly.front = bool(ld.get("front", False)) and kind == "camera"
    ly.follow = str(ld.get("follow", ""))[:16]
    ly.sens = max(0, min(int(ld.get("sens", 50)), 100))
    ly.rot = norm_rot(ld.get("rot", 0))
    ly.stops = norm_stops(ld.get("stops"))
    ck_set(ly, ld)
    lib_tag(ly)
    ly.trigger = ld.get("trigger", "always")
    ly.hotkey = ld.get("hotkey", "")
    ly.visible = bool(ld.get("visible", True)) if ly.trigger == "always" else False
    return ly

CK_KEYS = ("ck", "ckc", "ckb", "ckw", "cks", "ckch", "cksf", "ckv")

def norm_stops(v):
    out = []
    for st in (v if isinstance(v, list) else [])[:12]:
        if not isinstance(st, dict):
            continue
        try:
            out.append({"k": str(st.get("k", "")).lower()[:30], "t": max(0.0, round(float(st.get("t", 0)), 2)),
                        "sp": max(0.05, min(round(float(st.get("sp", 1.0)), 2), 4.0))})
        except Exception:
            pass
    return out

def norm_rot(v):
    try:
        v = float(v)
    except Exception:
        return 0.0
    v = (v + 180.0) % 360.0 - 180.0
    return 0.0 if abs(v) < 0.05 else round(v, 2)

def ck_set(ly, d):
    """aplica os ajustes de fundo verde que vierem em d (devolve True se mudou algo)"""
    ch = False
    if "ck" in d: ly.ck = bool(d["ck"]); ch = True
    if "ckc" in d:
        c = d["ckc"]
        ly.ckc = [max(0, min(int(x), 255)) for x in c][:3] if isinstance(c, (list, tuple)) and len(c) >= 3 else None
        ch = True
    for k, lo, hi in (("ckb", 0, 100), ("ckw", 0, 100), ("cks", 0, 100), ("ckch", -10, 10), ("cksf", 0, 10)):
        if k in d:
            setattr(ly, k, max(lo, min(int(round(float(d[k]))), hi))); ch = True
    if "ckv" in d: ly.ckv = bool(d["ckv"]); ch = True
    return ch

def ck_auto(fr):
    """cor do fundo: mediana das bordas do quadro (o fundo verde costuma encher as bordas)"""
    h, w = fr.shape[:2]
    b = max(2, min(h, w) // 40)
    px = np.concatenate([fr[:b].reshape(-1, 3), fr[-b:].reshape(-1, 3), fr[:, :b].reshape(-1, 3), fr[:, -b:].reshape(-1, 3)])
    g = px.astype(np.int16)
    sat = g.max(1) - g.min(1)
    if (sat > 40).sum() > len(px) * 0.2:                  # usa so os pixels bem coloridos (o fundo)
        px = px[sat > 40]
    return [int(x) for x in np.median(px, 0)]

def chroma(fr, ly):
    """recorte de fundo verde no estilo Keylight: matte pela diferenca de cor + limpar fundo/personagem + tirar o verde das bordas"""
    c = ly.ckc or ck_auto(fr)
    p = int(np.argmax(c)); o1, o2 = [i for i in range(3) if i != p]
    f = fr.astype(np.int16)
    P = f[:, :, p]
    mx = np.maximum(f[:, :, o1], f[:, :, o2])
    diff = P - mx                                          # quanto "mais verde" que o resto
    sd = float(max(c[p] - max(c[o1], c[o2]), 24))
    a = 1.0 - diff.astype(np.float32) / sd                 # 1 = personagem, 0 = fundo
    cb = ly.ckb / 100.0 * 0.6; cw = 1.0 - ly.ckw / 100.0 * 0.6
    a = np.clip((a - cb) / max(cw - cb, 0.05), 0, 1)
    if ly.ckch:
        k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * abs(ly.ckch) + 1, 2 * abs(ly.ckch) + 1))
        a = cv2.erode(a, k) if ly.ckch > 0 else cv2.dilate(a, k)
    if ly.cksf:
        a = cv2.GaussianBlur(a, (0, 0), ly.cksf * 0.6)
    a8 = (a * 255).astype(np.uint8)
    if ly.ckv:                                             # conferir: o recorte em preto e branco
        return cv2.cvtColor(a8, cv2.COLOR_GRAY2BGR), None
    if ly.cks:
        sp = np.clip(diff, 0, None) * (ly.cks / 100.0)
        f[:, :, p] = P - sp.astype(np.int16)
        fr = np.clip(f, 0, 255).astype(np.uint8)
    return fr, a8

def rot_img(r, a, deg):
    """gira imagem + alpha em volta do centro, aumentando a area pra nao cortar as pontas"""
    h, w = r.shape[:2]
    M = cv2.getRotationMatrix2D((w / 2.0, h / 2.0), -deg, 1.0)
    cs, sn = abs(M[0, 0]), abs(M[0, 1])
    nw, nh = int(round(h * sn + w * cs)), int(round(h * cs + w * sn))
    M[0, 2] += nw / 2.0 - w / 2.0; M[1, 2] += nh / 2.0 - h / 2.0
    if a is None:
        a = np.full((h, w), 255, np.uint8)
    r2 = cv2.warpAffine(r, M, (nw, nh), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT, borderValue=(0, 0, 0))
    a2 = cv2.warpAffine(a, M, (nw, nh), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT, borderValue=0)
    return r2, a2, nw, nh

MASK_KEYS = ("mask", "mask_keys", "feather", "mask_inv")
LIB_MAP = {}            # nome do arquivo baixado -> {"lib":..,"mlink":..} (liga camadas antigas a biblioteca)

def lib_tag(ly):
    """camada antiga (antes do 1.14) sem id da biblioteca: descobre pelo nome do arquivo"""
    if ly.path and (not ly.lib or not ly.mlink):
        m = LIB_MAP.get(os.path.basename(ly.path))
        if m:
            ly.lib = ly.lib or str(m.get("lib", ""))[:60]
            ly.mlink = ly.mlink or str(m.get("mlink", ""))[:40]

def mask_of(ly):
    return {"mask": ly.mask, "mask_keys": ly.mask_keys, "feather": ly.feather, "mask_inv": ly.mask_inv}

def new_scene(name, layers=None):
    return {"id": uuid.uuid4().hex[:8], "name": name, "hotkey": "", "layers": layers or []}

def apply_mask(ly, alpha, shape):
    mk = ly.cur_mask()
    if len(mk) < 2:
        return alpha
    h, w = shape[:2]
    key = (w, h, json.dumps(mk), int(ly.feather), ly.mask_inv)
    if ly._mk != key:
        m = np.zeros((h, w), np.uint8)
        pts = np.round(mask_poly(mk, w, h) * 4).astype(np.int32)   # subpixel (shift=2)
        cv2.fillPoly(m, [pts], 255, lineType=cv2.LINE_AA, shift=2)
        if ly.mask_inv:
            m = 255 - m
        if ly.feather > 0:
            k = int(ly.feather) * 2 + 1
            m = cv2.GaussianBlur(m, (k, k), 0)
        ly._mk, ly._mv = key, m
    if alpha is None:
        return ly._mv
    return cv2.multiply(alpha, ly._mv, scale=1 / 255.0)

# ---------------- motor ---------------------------------------------------------
class Engine:
    def __init__(self):
        self.scenes = [new_scene("Cena 1")]   # cada cena tem suas camadas; so uma ativa
        self.cur = self.scenes[0]
        self.fade_prev = None
        self.fade_t0 = 0.0
        self.last_canvas = None
        self.lock = threading.Lock()
        self.W, self.H, self.FPS = 1920, 1080, 30      # a cena e montada em 16:9 (igual sempre foi)
        self.out = "ometv"                             # saida da camera virtual: "ometv" (corta o centro 6:5, sem tarja), "43" ou "full" (16:9 inteiro)
        self.amador = 0                                # filtro "camera amadora": 0 desligado, 1 leve, 2 medio, 3 forte
        self._am = None
        self.am_custom = [55, 50, 55, 50]              # valores do modo "personalizado" (4)
        self.audio = AudioOut(self)                    # som dos videos pro OmeTV (VB-Cable)
        self.cam_index = 0
        self.cam_name = ""           # nome da webcam escolhida (vale mais que o numero)
        self.cam_names = []
        self.mirror = False
        self.backend = "unitycapture"
        self.want_live = False
        self.live = False
        self.warn = ""
        self.cam = None
        self.vcam = None
        self.jpeg = None
        self.jpeg_n = 0
        self.cam_cmd = None
        self.cam_frame = None
        self.cam_mask = None
        self.seg_pair = None        # (quadro, mascara, mascara da frente) do ultimo recorte
        self._mk = None             # recortes usados neste quadro de saida (sincronizado)
        self.cam_mask_f = None      # mascara da "pessoa na frente" (pessoa + o que nao esta na foto da sala vazia)
        self.plate = None           # foto da sala vazia, pequena e suavizada (float32 270x480x3)
        self.plate_t = 0
        self.test_src = ""       # video no lugar da webcam (teste)
        self.test_only = False   # ligou so pra testar (sem webcam e sem camera virtual)
        self.plate_mirror = False
        self._pmf = None
        self.cam_n = 0
        self.need_seg = False
        self._pm = None
        self._cam_run = False
        self._cam_thread = None
        self.cam_released = False
        self.stats = {"out": 0, "cam": 0, "seg": 0}
        self.cam_info = ""
        self.load_plate()
        self.exp_manual = False     # exposicao manual (trava 30fps no escuro)
        self.exp = -6               # 2^-6 s = 1/64 s
        self.cam_cmd2 = None        # 'exposure' -> reaplicar exposicao
        self.kick = threading.Event()          # acorda o motor na hora que algo muda
        self.jcond = threading.Condition()     # avisa o preview que tem quadro novo
        self._dirty = 0.0
        self.pnp_id = ""
        self.ometv = False
        self.ome_t0 = 0.0           # quando ligou o modo OmeTV pela 1a vez desde que abriu o Meikam
        self.ome_fired = set()      # camadas "aparece sozinho no OmeTV" que ja apareceram
        self.ometv_until = 0
        self.rec = None              # gravacao da webcam em andamento
        self.pv_canvas = None
        self.pv_evt = threading.Event()
        self.hist = {}               # desfazer/refazer por cena: id -> {"u": [...], "r": [...]}
        self._hist_t = 0.0
        self._hist_k = None
        self._hold = 0               # >0 = mudancas nao viram passo novo (restaurando / agrupando)

    # camadas da cena ativa (indice 0 = atras, ultimo = frente)
    @property
    def layers(self):
        return self.cur["layers"]

    @layers.setter
    def layers(self, v):
        self.cur["layers"] = v

    # ---- cenas ----
    def find_scene(self, sid):
        for sc in self.scenes:
            if sc["id"] == sid:
                return sc
        return None

    def activate_scene(self, sid):
        sc = self.find_scene(sid)
        if not sc or sc is self.cur:
            return
        if self.last_canvas is not None:              # transicao suave entre cenas
            self.fade_prev = self.last_canvas.copy()
            self.fade_t0 = time.time()
        old = self.cur
        for ly in sc["layers"]:
            ly.setup()
        with self.lock:
            self.cur = sc
        for ly in old["layers"]:
            ly.release()
        self.rebind_hotkeys(); self.save_scene()

    def add_scene(self, name=None, copy=False):
        name = name or ("Cena %d" % (len(self.scenes) + 1))
        layers = []
        if copy:
            for l in self.cur["layers"]:
                ly = layer_from(layer_to_save(l, self.W, self.H), new_id=True)
                if ly:
                    layers.append(ly)
        sc = new_scene(name, layers)
        self.scenes.append(sc)
        self.activate_scene(sc["id"])
        return sc

    def update_scene(self, sid, p):
        sc = self.find_scene(sid)
        if not sc:
            return
        if "name" in p: sc["name"] = str(p["name"])[:40] or sc["name"]
        if "hotkey" in p: sc["hotkey"] = str(p["hotkey"]).lower()
        if "order" in p:
            order = {i: n for n, i in enumerate(p["order"])}
            self.scenes.sort(key=lambda x: order.get(x["id"], 999))
        self.rebind_hotkeys(); self.save_scene()

    def remove_scene(self, sid):
        sc = self.find_scene(sid)
        if not sc or len(self.scenes) < 2:
            return
        if sc is self.cur:
            other = next(x for x in self.scenes if x is not sc)
            self.activate_scene(other["id"])
        for ly in sc["layers"]:
            ly.release()
        self.scenes = [x for x in self.scenes if x is not sc]
        self.rebind_hotkeys(); self.save_scene()

    # ---- arquivo ----
    def save_scene(self):
        self._dirty = time.time()              # salva quando parar de mexer (saver thread)
        self.kick.set()

    def _saver(self):
        while True:
            time.sleep(0.3)
            if self._dirty and time.time() - self._dirty > 0.5:
                self._dirty = 0.0
                self._save_now()

    def _save_now(self):
        try:
            data = {"settings": {"W": self.W, "H": self.H, "fps": self.FPS, "cam_index": self.cam_index, "cam_name": self.cam_name, "qv": 4, "out": self.out, "audio": {"on": self.audio.on, "mon": self.audio.mon, "vol": self.audio.vol}, "amador": self.amador, "am_custom": self.am_custom,
                                 "mirror": self.mirror, "pnp_id": self.pnp_id,
                                 "exp_manual": self.exp_manual, "exp": self.exp},
                    "active": self.cur["id"],
                    "scenes": [{"id": sc["id"], "name": sc["name"], "hotkey": sc["hotkey"],
                                "layers": [layer_to_save(l, self.W, self.H) for l in sc["layers"]]}
                               for sc in self.scenes]}
            tmp = SCENE + ".tmp"
            with open(tmp, "w", encoding="utf-8") as f:
                json.dump(data, f, ensure_ascii=False, indent=1)
            os.replace(tmp, SCENE)
        except Exception as e:
            print("[aviso] nao salvei a cena:", e)

    def load_scene(self):
        if not os.path.exists(SCENE):
            return
        try:
            with open(SCENE, "r", encoding="utf-8") as f:
                d = json.load(f)
        except Exception as e:
            print("[aviso] cena.json invalido:", e)
            return
        s = d.get("settings", {})
        self.W = int(s.get("W", self.W)); self.H = int(s.get("H", self.H))
        if s.get("qv", 0) < 2 and (self.W, self.H) == (1280, 720):   # cenas antigas: sobe pra 1080p
            self.W, self.H = 1920, 1080
        self.out = s.get("out", "ometv") if s.get("out") in ("ometv", "43", "full") else "ometv"
        undo = s.get("qv", 0) == 3 and abs(self.W / self.H - 16 / 9) > 0.02   # 1.21.0 tinha mudado a cena pra 6:5: volta pra 16:9
        if undo:
            self.out = "43" if abs(self.W / self.H - 4 / 3) < 0.02 else "ometv"
            self.W, self.H = (1920, 1080) if self.H >= 900 else (1280, 720)
        self.amador = max(0, min(4, int(s.get("amador", 0))))
        au = s.get("audio") or {}
        self.audio.mon = bool(au.get("mon", True)); self.audio.vol = max(0, min(int(au.get("vol", 100)), 200))
        self._audio_on = bool(au.get("on", False))     # liga so depois que tudo carregou
        ac = s.get("am_custom")
        if isinstance(ac, list) and len(ac) == 4:
            self.am_custom = [max(0, min(100, int(v))) for v in ac]
        self.FPS = 60 if int(s.get("fps", self.FPS)) >= 45 else 30; self.cam_index = int(s.get("cam_index", 0)); self.cam_name = s.get("cam_name", "")
        self.mirror = bool(s.get("mirror", False)); self.pnp_id = s.get("pnp_id", "")
        self.exp_manual = bool(s.get("exp_manual", False)); self.exp = int(s.get("exp", -6))
        raw = d.get("scenes") or [{"id": uuid.uuid4().hex[:8], "name": "Cena 1", "hotkey": "", "layers": d.get("layers", [])}]
        scenes = []
        for sd in raw:
            sc = new_scene(sd.get("name") or "Cena", [x for x in (layer_from(ld) for ld in sd.get("layers", [])) if x])
            sc["id"] = sd.get("id", sc["id"]); sc["hotkey"] = sd.get("hotkey", "")
            scenes.append(sc)
        if scenes:
            if undo:
                for sc in scenes:
                    for ly in sc["layers"]:
                        unfill_fullscreen(ly)
                print("[ok] cena voltou pro 16:9; a saida do OmeTV corta o centro")
                self._dirty = time.time()
            self.scenes = scenes
            self.cur = self.find_scene(d.get("active")) or scenes[0]
            for ly in self.cur["layers"]:
                ly.setup()
        print("[ok] %d cenas carregadas, ativa: %s (%d camadas)" % (len(self.scenes), self.cur["name"], len(self.layers)))

    # ---- desfazer / refazer (Ctrl+Z / Ctrl+Shift+Z) ----
    def snap(self):
        return json.loads(json.dumps([layer_to_save(l, self.W, self.H) for l in self.layers]))

    def remember(self, key=None):
        """guarda o estado da cena antes de uma mudanca. Mudancas seguidas do mesmo tipo
        (arrastar, mexer num slider) viram um passo so."""
        if self._hold:
            return
        now = time.time()
        if key is not None and key == self._hist_k and now - self._hist_t < 0.8:
            self._hist_t = now
            return
        h = self.hist.setdefault(self.cur["id"], {"u": [], "r": []})
        h["u"].append(self.snap())
        del h["u"][:-100]
        h["r"].clear()
        self._hist_t = now
        self._hist_k = key

    def undo(self, redo=False):
        h = self.hist.get(self.cur["id"])
        if not h:
            return False
        src, dst = (h["r"], h["u"]) if redo else (h["u"], h["r"])
        if not src:
            return False
        dst.append(self.snap())
        self.restore(src.pop())
        self._hist_k = None
        return True

    def restore(self, state):
        self._hold += 1
        try:
            old = {l.id: l for l in self.layers}
            new, upd = [], []
            for d in state:
                ly = old.pop(d.get("id"), None)
                if ly is None:                              # camada apagada: volta do arquivo
                    ly = layer_from(d)
                    if not ly:
                        continue
                    ly.setup()
                else:
                    upd.append(d)
                new.append(ly)
            with self.lock:
                self.layers = new
            for ly in old.values():                         # camada que nao existia: sai
                ly.release()
            for d in upd:
                self.update_layer(d["id"], {k: v for k, v in d.items() if k not in ("id", "kind", "path")})
        finally:
            self._hold -= 1
        self.rebind_hotkeys(); self.save_scene()

    # ---- camadas ----
    def find(self, lid):
        for ly in self.layers:
            if ly.id == lid:
                return ly
        return None

    # ---- gravar a webcam (vira uma camada de video) ----
    def rec_start(self):
        if self.rec:
            return True, ""
        if not self.live or self.cam_frame is None:
            return False, "Ligue a camera antes de gravar."
        d = os.path.join(MIDIA, "gravacoes"); os.makedirs(d, exist_ok=True)
        n = 1 + sum(1 for sc in self.scenes for l in sc["layers"] if l.name.startswith("Gravação "))
        name = "Gravação %d" % n
        path = os.path.join(d, time.strftime("gravacao_%Y%m%d_%H%M%S.mp4"))
        fr = self.cam_frame
        h, w = fr.shape[:2]
        tmp = os.path.join(tempfile.gettempdir(), "meikam_rec_%d.mp4" % os.getpid())   # caminho sem acento
        vw = cv2.VideoWriter(tmp, cv2.VideoWriter_fourcc(*"mp4v"), 30.0, (w, h))
        if not vw.isOpened():
            return False, "Nao consegui criar o arquivo de video."
        rec = {"vw": vw, "tmp": tmp, "path": path, "name": name, "t0": time.time(), "run": True, "size": (w, h)}
        def worker():
            nxt = time.time()
            while rec["run"]:
                f = self.cam_frame
                if f is not None:
                    if (f.shape[1], f.shape[0]) != rec["size"]:
                        f = cv2.resize(f, rec["size"])
                    vw.write(f)                        # 30 quadros por segundo: o tempo fica igual ao real
                nxt += 1 / 30.0
                d = nxt - time.time()
                if d > 0:
                    time.sleep(d)
                elif d < -0.5:
                    nxt = time.time()
            vw.release()
            rec["done"] = True
        threading.Thread(target=worker, daemon=True).start()
        self.rec = rec
        return True, ""

    def rec_stop(self):
        rec = self.rec
        if not rec:
            return None, "Nao estava gravando."
        self.rec = None
        rec["run"] = False
        for _ in range(100):
            if rec.get("done"):
                break
            time.sleep(0.05)
        if time.time() - rec["t0"] < 0.5:
            return None, "Gravacao curta demais."
        try:
            shutil.move(rec["tmp"], rec["path"])
        except Exception:
            rec["path"] = rec["tmp"]
        ly = self.add_layer("video", rec["name"], rec["path"])
        self.update_layer(ly.id, {"trigger": "hotkey", "loop": False})
        return ly, ""

    def add_layer(self, kind, name, path=None):
        self.remember()
        ly = Layer(kind, name, path)
        if kind == "video":
            ly.loop = True
        ly.setup()
        with self.lock:
            if kind == "camera":
                self.layers.append(ly)                  # webcam entra na frente
            elif any(l.front for l in self.layers):     # tem "pessoa na frente": midia entra logo abaixo dela
                fi = next(i for i, l in enumerate(self.layers) if l.front)
                self.layers.insert(fi, ly)
            else:
                cams = [i for i, l in enumerate(self.layers) if l.kind == "camera"]
                if cams:
                    self.layers.insert(cams[0], ly)     # midia entra atras da webcam
                else:
                    self.layers.append(ly)
        self.rebind_hotkeys(); self.save_scene()
        return ly

    def remove_layer(self, lid):
        self.remember()
        with self.lock:
            ly = self.find(lid)
            if ly:
                ly.release()
                self.layers = [x for x in self.layers if x.id != lid]
        self.rebind_hotkeys(); self.save_scene()

    def reorder(self, ids):
        self.remember()
        with self.lock:
            order = {i: n for n, i in enumerate(ids)}
            self.layers.sort(key=lambda l: (l.front, order.get(l.id, 999)))   # "pessoa na frente" sempre no topo
        self.save_scene()

    def mask_sync(self, ly):
        """mascara ligada: copia a mascara desta camada pras outras com o mesmo mlink (mesma posicao no video)"""
        for o in self.layers:
            if o is not ly and o.mlink == ly.mlink:
                o.mask = [list(x) for x in ly.mask]
                o.mask_keys = [{"t": k["t"], "mask": [list(x) for x in k["mask"]]} for k in ly.mask_keys]
                o.feather = ly.feather; o.mask_inv = ly.mask_inv
                o._mk = None

    def update_layer(self, lid, p, hist=True):
        ly = self.find(lid)
        if not ly:
            return
        if ly.front and ly.follow:                      # mexer na "pessoa na frente" = mexer na webcam (ficam sempre alinhadas)
            base = self.find(ly.follow)
            fk = {"x", "y", "scale", "flip", "rot", "bri", "con", "sat", "tmp", "mask", "mask_inv", "feather"}
            if base is not None and fk & set(p):
                self.update_layer(base.id, {k: v for k, v in p.items() if k in fk}, hist)
                p = {k: v for k, v in p.items() if k not in fk}
                if not p:
                    return
        if hist and not set(p) <= {"seek", "hold"}:     # pausar/andar no video nao vira passo de desfazer
            self.remember((lid, tuple(sorted(k for k in p if k not in ("seek", "hold")))))
        if ly.player is not None:
            if "hold" in p: ly.player.hold = bool(p["hold"])
            if "seek" in p: ly.player.seek(p["seek"])
        if "mask_keys" in p: ly.mask_keys = norm_keys(p["mask_keys"])
        if "excl" in p: ly.excl = str(p["excl"]).strip().lower()[:30]
        if "off" in p: ly.off = bool(p["off"])
        if "then" in p: ly.then = str(p["then"] or "")[:16]
        if "delay" in p: ly.delay = max(0.0, min(float(p["delay"] or 0), 30.0))
        if "ome_min" in p: ly.ome_min = max(0, min(int(float(p["ome_min"] or 0)), 600))
        if "folder" in p:
            f = str(p["folder"]).strip()[:40]
            if f != ly.folder:
                ly.folder = f
                if f:                                   # junta com as outras da pasta (logo acima da mais da frente)
                    with self.lock:
                        mates = [i for i, o in enumerate(self.layers) if o.folder == f and o is not ly]
                        if mates:
                            self.layers.remove(ly)
                            mates = [i for i, o in enumerate(self.layers) if o.folder == f]
                            self.layers.insert(mates[-1] + 1, ly)
        if "name" in p: ly.name = str(p["name"])[:60]
        if "hotkey" in p: ly.hotkey = str(p["hotkey"]).lower()
        for k in ("x", "y", "scale"):
            if k in p: setattr(ly, k, float(p[k]))
        ly.scale = max(0.02, min(ly.scale, 8.0))
        if "remove_bg" in p: ly.remove_bg = bool(p["remove_bg"])
        if "mask" in p:
            ly.mask = norm_mask(p["mask"])
            if len(ly.mask) < 2: ly.mask_keys = []
        if "feather" in p: ly.feather = max(0, min(int(p["feather"]), 300))
        if "mask_inv" in p: ly.mask_inv = bool(p["mask_inv"])
        if "sens" in p: ly.sens = max(0, min(int(p["sens"]), 100))
        if "rot" in p: ly.rot = norm_rot(p["rot"]); ly._pc = (None, None)
        if "stops" in p: ly.stops = norm_stops(p["stops"])
        if any(k in p for k in CK_KEYS):
            ck_set(ly, p)
            if ly.ck and ly.ckc is None:                # ligou agora: descobre a cor do fundo sozinho
                src = ly.player.raw if ly.player is not None else (ly.img[:, :, :3] if ly.img is not None else None)
                if src is not None:
                    ly.ckc = ck_auto(src)
            ly.ck_apply()
        if "showcut" in p: ly.showcut = bool(p["showcut"])
        if "mlink" in p: ly.mlink = str(p["mlink"] or "").strip().lower()[:40]
        if ly.mlink and any(k in p for k in MASK_KEYS):
            self.mask_sync(ly)                      # mudou a mascara: muda nas ligadas tambem
        elif ly.mlink and "mlink" in p:             # acabou de ligar: pega a mascara das outras
            src = next((o for o in self.layers if o is not ly and o.mlink == ly.mlink), None)
            if src: self.mask_sync(src)
        if "bri" in p: ly.bri = max(-100, min(int(p["bri"]), 100))
        if "con" in p: ly.con = max(50, min(int(p["con"]), 150))
        if "sat" in p: ly.sat = max(0, min(int(p["sat"]), 200))
        if "tmp" in p: ly.tmp = max(-100, min(int(p["tmp"]), 100))
        if "fin" in p: ly.fin = max(0.0, min(float(p["fin"]), 10.0))
        if "fout" in p: ly.fout = max(0.0, min(float(p["fout"]), 10.0))
        if "op" in p: ly.alpha = max(0, min(int(p["op"]), 100))
        if "flip" in p: ly.flip = bool(p["flip"])
        if "fit" in p and p["fit"] in ("fit", "fill", "stretch", "ext"): ly.fit = p["fit"]; ly._fitc = (None, None); ly._pc = (None, None)
        if "freeze" in p: ly.freeze = max(0.0, min(float(p["freeze"] or 0), 10.0))
        if "vol" in p: ly.vol = max(0, min(int(p["vol"] or 0), 200))
        if "loop" in p:
            ly.loop = bool(p["loop"])
            if ly.player:
                ly.player.loop = ly.loop
                if ly.loop and ly.player.ended and ly.visible:
                    ly.player.restart()
        if "trigger" in p and p["trigger"] != ly.trigger:
            ly.trigger = p["trigger"]
            ly.set_visible(ly.trigger == "always")
            if ly.player:
                ly.player.playing = ly.visible
                if ly.visible:
                    ly.player.restart()
        if "visible" in p and ly.trigger == "always":
            ly.set_visible(p["visible"])
            if ly.player:
                ly.player.playing = ly.visible
                if ly.visible and ly.player.ended:
                    ly.player.restart()
            if ly.visible:
                self.solo(ly)
        if ly.kind == "camera" and not ly.front:      # a copia da frente acompanha a webcam
            for o in self.layers:
                if o.front and o.follow == ly.id:
                    o.x, o.y, o.scale, o.flip, o.rot = ly.x, ly.y, ly.scale, ly.flip, ly.rot
                    o.bri, o.con, o.sat, o.tmp = ly.bri, ly.con, ly.sat, ly.tmp
                    o.mask, o.mask_inv, o.feather = ly.mask, ly.mask_inv, ly.feather
                    if o.visible != ly.visible and ly.trigger == "always":
                        o.set_visible(ly.visible)
        if "hotkey" in p or "trigger" in p or "stops" in p:
            self.rebind_hotkeys()
        self.save_scene()

    def stop_go(self, lid, i):
        """parada: anda o video ate o momento escolhido (camera lenta) e fica parado la. t=0 volta pro comeco e some"""
        ly = self.find(lid)
        if not ly or ly.off or ly.player is None or not (0 <= i < len(ly.stops)):
            return
        st = ly.stops[i]
        p = ly.player
        self.kick.set()
        hide = st["t"] <= 0.04
        if not ly.visible:
            if hide:
                return
            ly.set_visible(True); p.playing = True
            p.goto(st["t"], st["sp"], from_start=True)
            self.solo(ly)
        elif not hide and p.parked and abs(p.pos - st["t"]) < 0.06:
            p.goto(0, self._hide_sp(ly, st["sp"]), hide=True)   # mesma tecla de novo: volta o video (rewind) e some
        else:
            p.goto(st["t"], st["sp"], hide=hide)

    def _hide_sp(self, ly, sp):
        h = [x for x in ly.stops if x["t"] <= 0.04]
        return h[0]["sp"] if h else sp

    def make_front(self, lid):
        """webcam vira fundo real (inteira, la atras) + copia so com a pessoa no topo: as coisas passam por tras dela"""
        base = self.find(lid)
        if not base or base.kind != "camera" or base.front:
            return None
        old = next((o for o in self.layers if o.front and o.follow == base.id), None)
        if old:
            return old
        self.remember()
        self._hold += 1
        try:
            fr = Layer("camera", "Pessoa na frente")
            for k in ("x", "y", "scale", "flip", "rot", "bri", "con", "sat", "tmp", "trigger", "hotkey", "fin", "fout"):
                setattr(fr, k, getattr(base, k))
            fr.visible = base.visible
            fr.remove_bg = True; fr.front = True; fr.follow = base.id
            fr.setup()
            with self.lock:
                base.remove_bg = False                  # o fundo continua sendo a sala de verdade
                self.layers.remove(base)
                self.layers.insert(0, base)             # webcam inteira vai pro fundo
                self.layers.append(fr)
        finally:
            self._hold -= 1
        self.rebind_hotkeys(); self.save_scene()
        return fr

    # ---- foto da sala vazia ----
    def _plate_small(self, img):
        s = cv2.resize(img, (960, 540), interpolation=cv2.INTER_AREA).astype(np.float32)
        return cv2.GaussianBlur(s, (7, 7), 0)

    def load_plate(self):
        try:
            img = cv2.imdecode(np.fromfile(os.path.join(DATA, "sala-vazia.png"), np.uint8), cv2.IMREAD_COLOR)
            if img is not None:
                self.plate = self._plate_small(img)
                self.plate_t = os.path.getmtime(os.path.join(DATA, "sala-vazia.png"))
                with open(os.path.join(DATA, "sala-vazia.json"), encoding="utf-8") as f:
                    self.plate_mirror = bool(json.load(f).get("mirror", False))
        except Exception:
            pass

    def shoot_plate(self):
        fr = self.cam_frame
        if fr is None or not self.live:
            return False
        img = cv2.resize(fr, (960, 540), interpolation=cv2.INTER_AREA)
        ok, buf = cv2.imencode(".png", img)
        if not ok:
            return False
        os.makedirs(DATA, exist_ok=True)
        buf.tofile(os.path.join(DATA, "sala-vazia.png"))
        with open(os.path.join(DATA, "sala-vazia.json"), "w", encoding="utf-8") as f:
            json.dump({"mirror": self.mirror}, f)
        self.plate = self._plate_small(img); self.plate_t = time.time(); self.plate_mirror = self.mirror
        self._pmf = None
        return True

    def set_test_src(self, path):
        """troca a webcam por um video (path) ou volta pra webcam (path vazio)"""
        self.test_src = path or ""
        self._pm = None; self._pmf = None
        if not self.live:
            return
        old, self.cam = self.cam, None
        if old is not None:
            try: old.release()
            except Exception: pass
        if self.test_src:
            self.cam = self._open_cam()
        elif not self.test_only:
            threading.Thread(target=self._grab_worker, daemon=True).start()

    def plate_from_image(self, img):
        img = cv2.resize(img, (960, 540), interpolation=cv2.INTER_AREA)
        ok, buf = cv2.imencode(".png", img)
        if not ok:
            return False
        os.makedirs(DATA, exist_ok=True)
        buf.tofile(os.path.join(DATA, "sala-vazia.png"))
        with open(os.path.join(DATA, "sala-vazia.json"), "w", encoding="utf-8") as f:
            json.dump({"mirror": self.mirror}, f)
        self.plate = self._plate_small(img); self.plate_t = time.time(); self.plate_mirror = self.mirror
        self._pmf = None
        return True

    def clear_plate(self):
        self.plate = None; self.plate_t = 0; self._pmf = None
        for fn in ("sala-vazia.png", "sala-vazia.json"):
            try:
                os.remove(os.path.join(DATA, fn))
            except Exception:
                pass

    def trigger_layer(self, lid, now=False):
        ly = self.find(lid)
        if not ly or ly.off:                        # pasta desligada: tecla nao faz nada
            return
        if not hasattr(self, "_pend"):
            self._pend = {}
        t = self._pend.pop(lid, None)
        if t is not None:                           # apertou de novo enquanto esperava: cancela
            t.cancel(); return
        if not now and ly.delay > 0 and ly.trigger == "hotkey" and not ly.visible:
            t = threading.Timer(ly.delay, lambda: (self._pend.pop(lid, None), self.trigger_layer(lid, True)))
            t.daemon = True; self._pend[lid] = t; t.start()
            return
        self.kick.set()
        if ly.trigger == "always":
            self.update_layer(lid, {"visible": not ly.visible}, hist=False)   # tecla na live nao vira passo de desfazer
            return
        if ly.kind == "video" and ly.stops and ly.player is not None:   # tem paradas: tecla da camada mostra / esconde voltando o video
            p = ly.player
            if ly.visible:
                p.goto(0, self._hide_sp(ly, 1.0), hide=True)
            else:
                ly.set_visible(True); p.playing = True
                p.goto(p.dur or 999, 1.0, from_start=True)
                self.solo(ly)
            return
        if ly.kind == "video" and not ly.loop:
            ly.set_visible(True)                    # video sem loop: cada toque toca do inicio
            self._start_play(ly)
            self.solo(ly)
        elif ly.visible:
            ly.set_visible(False)
            self._cancel_freeze(ly)
            if ly.player: ly.player.playing = False
        else:
            ly.set_visible(True)
            if ly.player:
                self._start_play(ly)
            self.solo(ly)

    def _cancel_freeze(self, ly):
        t = ly._fzt
        ly._fzt = None
        if t is not None:
            t.cancel()

    def _start_play(self, ly):
        """toca do comeco; se a camada tiver 'quadro parado', fica no 1o quadro por esse tempo antes de andar"""
        self._cancel_freeze(ly)
        p = ly.player
        if p is None:
            return
        want = p.rn + 1
        p.restart()
        for _ in range(60):                          # espera voltar pro 1o quadro (evita piscar o ultimo)
            if p.rn >= want or p._stop:
                break
            time.sleep(0.004)
        if ly.freeze > 0 and ly.kind == "video":
            p.playing = False
            t = threading.Timer(ly.freeze, lambda: setattr(p, "playing", bool(ly.visible)))
            t.daemon = True; ly._fzt = t; t.start()
        else:
            p.playing = True

    def chain_to(self, nxt):
        nxt.set_visible(True)
        nxt._vt = time.time() - 60                     # ja entra inteira (sem fade de entrada)
        if nxt.player:
            self._start_play(nxt)
        self.solo(nxt)
        self.kick.set()

    def make_sequence(self, ida, idb):
        """transicao (a) -> video (b): a toca na tecla, b entra logo depois com o 1o quadro parado 1 s. Os dois cobrem a webcam."""
        a, b = self.find(ida), self.find(idb)
        if not a or not b or a is b or a.kind != "video" or b.kind != "video":
            return None
        self.remember()
        self._hold += 1
        try:
            for ly in (a, b):
                self._cancel_freeze(ly)
                ly.loop = False; ly.trigger = "hotkey"; ly.set_visible(False)
                ly.x = ly.y = 0.0; ly.scale = 1.0; ly.rot = 0.0
                ly.then = ""; ly.freeze = 0.0
                if ly.player:
                    ly.player.loop = False; ly.player.playing = False
            a.fit = "ext"; b.fit = "fill"
            a.then = b.id; b.freeze = 1.0
            with self.lock:
                self.layers[:] = [l for l in self.layers if l is not a and l is not b] + [a, b]
        finally:
            self._hold -= 1
        self.rebind_hotkeys(); self.save_scene(); self.kick.set()
        return a

    def folder_op(self, name, p):
        """liga/desliga, renomeia ou desfaz uma pasta inteira (um passo de desfazer)"""
        self.remember()
        self._hold += 1
        try:
            for ly in [l for l in self.layers if l.folder == name]:
                if "off" in p: ly.off = bool(p["off"])
                if "rename" in p: ly.folder = str(p["rename"]).strip()[:40]
                if p.get("ungroup"): ly.folder = ""
        finally:
            self._hold -= 1
        self.kick.set(); self.save_scene()

    def solo(self, ly):
        """grupo de troca: quando esta aparece, as outras do mesmo grupo somem (com o fade de saida delas)"""
        if not ly.excl:
            return
        for o in self.layers:
            if o is not ly and o.excl == ly.excl and o.visible:
                o.set_visible(False)
                if o.player:
                    o.player.playing = False

    # ---- teclas globais (funcionam com o OmeTV na frente; precisa admin) ----
    def rebind_hotkeys(self):
        if not HAVE_KB:
            return
        try:
            kb.unhook_all_hotkeys()
        except Exception:
            pass
        for sc in self.scenes:
            if sc["hotkey"]:
                try:
                    kb.add_hotkey(sc["hotkey"], (lambda i: (lambda: self.activate_scene(i)))(sc["id"]),
                                  suppress=False, trigger_on_release=False)
                except Exception as e:
                    print("[aviso] tecla '%s' invalida: %s" % (sc["hotkey"], e))
        for ly in self.layers:
            if ly.hotkey:
                try:
                    kb.add_hotkey(ly.hotkey, (lambda i: (lambda: self.trigger_layer(i)))(ly.id),
                                  suppress=False, trigger_on_release=False)
                except Exception as e:
                    print("[aviso] tecla '%s' invalida: %s" % (ly.hotkey, e))
            for n, st in enumerate(ly.stops):
                if st["k"]:
                    try:
                        kb.add_hotkey(st["k"], (lambda i, j: (lambda: self.stop_go(i, j)))(ly.id, n),
                                      suppress=False, trigger_on_release=False)
                    except Exception as e:
                        print("[aviso] tecla '%s' invalida: %s" % (st["k"], e))

    # ---- webcam ----
    def _measure(self, c, n=14):
        t, got = None, 0
        for i in range(n):
            ok, _ = c.read()
            if not ok:
                return 0.0
            if i == 3:
                t = time.time()                    # ignora os primeiros (camera acordando)
            elif i > 3:
                got += 1
        dt = time.time() - t
        return got / dt if dt > 0 else 0.0

    def _try_open(self, be, order, size=None):
        c = cv2.VideoCapture(self.cam_index, be)
        if not c.isOpened():
            return None, 0.0
        cw, ch = size or (self.W, self.H)
        mj = cv2.VideoWriter_fourcc(*"MJPG")
        if order == "mjpg_first":
            c.set(cv2.CAP_PROP_FOURCC, mj)
        c.set(cv2.CAP_PROP_FRAME_WIDTH, cw)
        c.set(cv2.CAP_PROP_FRAME_HEIGHT, ch)
        if order == "size_first":
            c.set(cv2.CAP_PROP_FOURCC, mj)
        c.set(cv2.CAP_PROP_FPS, self.FPS)
        try:
            c.set(cv2.CAP_PROP_BUFFERSIZE, 1)
        except Exception:
            pass
        self._apply_exposure(c)
        fps = self._measure(c)
        if fps <= 0:
            c.release()
            return None, 0.0
        return c, fps

    def _apply_exposure(self, c):
        try:
            if self.exp_manual:
                c.set(cv2.CAP_PROP_AUTO_EXPOSURE, 0.25)
                c.set(cv2.CAP_PROP_EXPOSURE, float(self.exp))
            else:
                c.set(cv2.CAP_PROP_AUTO_EXPOSURE, 0.75)
        except Exception:
            pass

    def pick_cam(self, avoid=None):
        """acha o numero certo da webcam pelo nome. Retorna True se conseguiu identificar."""
        names = dshow_names()
        if not names:
            return False
        self.cam_names = names
        try:
            pn = [x.get("FriendlyName", "") for x in pnp_cams()]
        except Exception:
            pn = []
        real = [i for i in real_cam_indices(names, pn) if i != avoid]
        if not real:
            print("[webcam] nenhuma webcam de verdade ligada:", names)
            return None                                  # sabe os nomes e nao tem webcam real: nao abre virtual
        idx = next((i for i in real if names[i] == self.cam_name), None)   # a que o usuario escolheu
        if idx is None:
            idx = self.cam_index if self.cam_index in real else real[0]
        if idx != self.cam_index or names[idx] != self.cam_name:
            print("[webcam] usando '%s' (camera %d)" % (names[idx], idx))
            self.cam_index, self.cam_name = idx, names[idx]
            self.save_scene()
        return True

    def _open_cam(self):
        if self.test_src and os.path.exists(self.test_src):
            c = LoopCap(self.test_src)
            if c.isOpened():
                self.cam_info = "video de teste: " + os.path.basename(self.test_src)
                return c
        # qualidade primeiro (igual o OBS): fica na resolucao cheia se ela der pelo menos ~24 fps.
        # so cai pra 720p se a webcam nao aguentar a resolucao cheia nem a 24 fps.
        full = [(cv2.CAP_DSHOW, "mjpg_first", None), (cv2.CAP_DSHOW, "size_first", None),
                (cv2.CAP_MSMF, "mjpg_first", None), (cv2.CAP_DSHOW, "plain", None)]
        small = [(cv2.CAP_DSHOW, "mjpg_first", (1280, 720)), (cv2.CAP_MSMF, "mjpg_first", (1280, 720))] if self.W > 1280 else []
        good = self.FPS * 0.85                              # 30 -> 25,5 · 60 -> 51
        ok = min(good, 24.0)                                # fps minimo pra ficar na qualidade maxima
        best, bkey, info = None, None, ""
        for group in (full, small):
            if best is not None and bkey[0]:                # a resolucao cheia ja deu fps bom: nao testa 720p
                break
            for be, order, size in group:
                if best is not None and bkey[0] and bkey[2] >= good:
                    break
                try:
                    c, fps = self._try_open(be, order, size)
                except Exception:
                    c, fps = None, 0.0
                if c is None:
                    continue
                w, h = c.get(cv2.CAP_PROP_FRAME_WIDTH), c.get(cv2.CAP_PROP_FRAME_HEIGHT)
                fc = int(c.get(cv2.CAP_PROP_FOURCC))
                fcs = "".join(chr((fc >> 8 * i) & 0xFF) for i in range(4)).strip("\x00 ") or "?"
                name = {cv2.CAP_DSHOW: "DSHOW", cv2.CAP_MSMF: "MSMF"}.get(be, str(be))
                desc = "%s %s %dx%d %.0ffps" % (name, fcs, w, h, fps)
                print("[webcam] teste:", desc)
                key = (fps >= ok, int(w * h), fps)          # 1o: fps aceitavel, 2o: maior resolucao, 3o: mais fps
                if bkey is None or key > bkey:
                    if best is not None:
                        best.release()
                    best, bkey, info = c, key, desc
                else:
                    c.release()
        self.cam_info = info
        if best is not None:
            print("[webcam] usando:", info)
        return best

    def _grab_worker(self):
        for _ in range(24):
            if self.pick_cam() is None:                # depois do Modo OmeTV a ordem muda; webcam pode demorar a voltar
                time.sleep(0.5); continue
            c = self._open_cam()
            if c is not None:
                self.cam = c
                self.cam_released = False
                return
            time.sleep(0.5)
        self.warn = "nao consegui pegar a webcam de volta"

    def _cam_loop(self):
        # so le a webcam (o recorte roda em outra thread e nao segura a camera)
        t0, k = time.time(), 0
        last_ok, last_try = time.time(), 0.0
        BUSY = "A webcam nao esta mandando imagem. Feche o que estiver usando ela (navegador/OmeTV, OBS, Discord); o Meikam tenta de novo sozinho."
        while self._cam_run:
            if self.cam_cmd == "release":
                self.cam_cmd = None
                c, self.cam = self.cam, None
                if c is not None:
                    c.release()
                self.cam_released = True          # cam_frame fica congelado no ultimo quadro
            cam = self.cam
            if cam is None:
                time.sleep(0.03); continue
            if self.cam_cmd2 == "exposure":
                self.cam_cmd2 = None
                self._apply_exposure(cam)
            ok, fr = cam.read()
            if not ok:
                now = time.time()
                if now - last_ok > 3:                     # travou / outro programa pegou a webcam
                    self.stats["cam"] = 0
                    if self.warn != BUSY:
                        self.warn = BUSY
                    if now - last_try > 6 and not self.ometv:
                        if last_try:                      # ja reabriu essa e nao veio imagem: tenta outra webcam
                            bad = self.cam_index
                            self.cam_name = ""
                            r = self.pick_cam(avoid=bad)
                            if r is None:              # nao tem outra webcam real: tenta a mesma de novo
                                self.pick_cam()
                            elif r is False:           # nao deu pra ler os nomes: tenta o proximo numero
                                self.cam_index = (bad + 1) % 4
                                self.save_scene()
                        last_try = now
                        print("[webcam] sem imagem, tentando a camera", self.cam_index)
                        try:
                            cam.release()
                        except Exception:
                            pass
                        self.cam = None
                        nc = self._open_cam()
                        if self._cam_run and self.cam is None and self.cam_cmd != "release":
                            self.cam = nc
                        elif nc is not None:
                            nc.release()
                time.sleep(0.01); continue
            last_ok = time.time(); last_try = 0.0
            if self.warn == BUSY or self.warn.startswith("webcam nao abriu"):
                self.warn = ""
            W, H = self.W, self.H
            fh, fw = fr.shape[:2]
            if abs(fw / fh - W / H) > 0.01:          # formato diferente (ex.: webcam 16:9, saida OmeTV): corta o centro, nao estica
                if fw / fh > W / H:
                    cw = int(round(fh * W / H)); x0 = (fw - cw) // 2; fr = fr[:, x0:x0 + cw]
                else:
                    ch = int(round(fw * H / W)); y0 = (fh - ch) // 2; fr = fr[y0:y0 + ch]
            if fr.shape[1] != W or fr.shape[0] != H:
                fr = cv2.resize(fr, (W, H), interpolation=cv2.INTER_AREA if fr.shape[1] > W else cv2.INTER_CUBIC)
            if self.mirror and not self.test_src:   # video de teste ja vem como a live mostra
                fr = cv2.flip(fr, 1)
            self.cam_frame = fr
            self.cam_n += 1
            self.kick.set()                       # quadro novo: motor desenha na hora
            k += 1
            if time.time() - t0 >= 1:
                self.stats["cam"] = k; k = 0; t0 = time.time()
        c, self.cam = self.cam, None
        if c is not None:
            c.release()

    def _seg_loop(self):
        # recorte sempre no quadro mais novo, em linha separada: a camera nunca espera por ele
        done = -1
        K3 = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (3, 3))
        K9 = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9))
        K15 = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (15, 15))
        while self._cam_run:
            fr, n = self.cam_frame, self.cam_n
            if not self.need_seg or fr is None or n == done:
                time.sleep(0.004); continue
            rv = get_rvm()
            f = None if rv else get_seg()
            if rv is None and f is None:
                time.sleep(0.2); continue
            t = time.time()
            H, W = fr.shape[:2]
            fronts = [l for l in self.layers if l.front and l.visible]
            plain = any(l.kind == "camera" and l.remove_bg and l.visible and not l.front for l in self.layers)
            if rv is not None:
                try:
                    m = rv(fr)                               # pessoa, 0..1, ja estavel entre quadros
                except Exception as e:
                    print("[aviso] recorte bom parou:", str(e)[:120])
                    globals()["_rvm"] = False; continue
                self.stats["segm"] = rv.name()
            else:
                m = f(cv2.resize(fr, (256, 144), interpolation=cv2.INTER_AREA))
                if self._pm is not None and self._pm.shape == m.shape:
                    m = m * 0.65 + self._pm * 0.35   # suaviza entre quadros (borda nao treme)
                self._pm = m
                m = cv2.GaussianBlur(m, (3, 3), 0)
                self.stats["segm"] = "simples"
            if plain or not fronts:
                mm = cv2.resize(m, (W, H), interpolation=cv2.INTER_LINEAR)
                self.cam_mask = (np.clip(mm, 0, 1) * 255).astype(np.uint8)
            if fronts:
                person = cv2.resize(m, (W, H), interpolation=cv2.INTER_LINEAR)
                pl = self.plate
                if pl is not None and pl.shape[:2] == (540, 960):
                    # cadeira (e o que mais nao esta na foto da sala vazia), MAS so o que encosta na pessoa:
                    # reflexo na janela, desenho na parede etc. ficam de fora
                    if self.plate_mirror != self.mirror:
                        pl = cv2.flip(pl, 1)
                    sm = self._plate_small(fr)
                    lo = 48.0 - fronts[0].sens * 0.36              # sens 50 -> 30
                    # webcam mudou o brilho sozinha: compensa, medindo SO no fundo (a pessoa escura nao pode puxar a conta)
                    a4, b4 = sm[::4, ::4].reshape(-1, 3), pl[::4, ::4].reshape(-1, 3)
                    r4 = a4 / np.maximum(b4, 1.0)
                    g = np.clip(np.median(r4, 0), 0.5, 2.0)
                    for _ in range(3):
                        bg = np.abs(a4 - b4 * g).max(axis=1) < lo
                        if bg.sum() < 200:
                            break
                        g = np.clip(np.median(r4[bg], 0), 0.5, 2.0)
                    d = np.abs(sm - pl * g).max(axis=2)
                    dm = ((d > lo) * 255).astype(np.uint8)
                    dm = cv2.morphologyEx(dm, cv2.MORPH_OPEN, K3)
                    dm = cv2.morphologyEx(dm, cv2.MORPH_CLOSE, K9)
                    per = ((cv2.resize(m, (960, 540), interpolation=cv2.INTER_LINEAR) > 0.5) * 255).astype(np.uint8)
                    _, lab = cv2.connectedComponents(cv2.bitwise_or(dm, per), connectivity=8)
                    touch = np.unique(lab[cv2.dilate(per, K15) > 0])
                    c = (np.isin(lab, touch[touch > 0]) & (dm > 0)).astype(np.float32)
                    c = cv2.GaussianBlur(c, (9, 9), 0)
                    if self._pmf is not None and self._pmf.shape == c.shape:
                        c = c * 0.6 + self._pmf * 0.4
                    self._pmf = c
                    cf = cv2.resize(np.clip((c - 0.3) / 0.4, 0, 1), (W, H), interpolation=cv2.INTER_LINEAR)
                    person = np.maximum(person, cf)
                self.cam_mask_f = (np.clip(person, 0, 1) * 255).astype(np.uint8)
            self.seg_pair = (fr, self.cam_mask, self.cam_mask_f)   # quadro + recortes feitos dele (pra sincronizar)
            done = n
            self.stats["seg"] = int((time.time() - t) * 1000)
            tl = getattr(self, "_tlog", None)
            if tl is None:
                tl = self._tlog = [time.time(), 0, 0.0, 0.0]
            tl[1] += 1; tl[2] += time.time() - t; tl[3] += (rv.avg if rv is not None else 0)
            if time.time() - tl[0] >= 10:
                print("[recorte] %s: modelo %d ms, total %d ms, %d recortes/s | webcam %s fps, saida %s fps%s" % (
                    rv.name() if rv is not None else "simples", tl[3] / tl[1] * 1000, tl[2] / tl[1] * 1000,
                    tl[1] / (time.time() - tl[0]), self.stats.get("cam"), self.stats.get("out"),
                    " (sincronizado)" if self.stats.get("sync") else ""))
                self._tlog = [time.time(), 0, 0.0, 0.0]
            self.kick.set()

    def _flow_mask(self, old_fr, old_mask, cur_fr):
        """recorte atrasado -> posicao atual: mede o movimento entre o quadro do recorte e o atual e arrasta a mascara"""
        try:
            key = (id(old_fr), id(cur_fr))
            c = getattr(self, "_flc", None)
            if c and c[0] == key:
                return c[1]
            if not hasattr(self, "_dis"):
                self._dis = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_ULTRAFAST)
                gx, gy = np.meshgrid(np.arange(480, dtype=np.float32), np.arange(270, dtype=np.float32))
                self._grid = (gx, gy)
            g = lambda f: cv2.cvtColor(cv2.resize(f, (320, 180), interpolation=cv2.INTER_AREA), cv2.COLOR_BGR2GRAY)
            fl = self._dis.calc(g(cur_fr), g(old_fr), None)            # pra cada ponto de agora, onde ele estava
            if float(np.abs(fl).mean()) < 0.15:                       # quase parado: nao mexe
                out = old_mask
            else:
                fu = cv2.resize(fl, (480, 270)) * 1.5
                small = cv2.resize(old_mask, (480, 270), interpolation=cv2.INTER_AREA)
                w = cv2.remap(small, self._grid[0] + fu[..., 0], self._grid[1] + fu[..., 1], cv2.INTER_LINEAR,
                              borderMode=cv2.BORDER_REPLICATE)
                out = cv2.resize(w, (old_mask.shape[1], old_mask.shape[0]), interpolation=cv2.INTER_LINEAR)
            self._flc = (key, out)
            return out
        except Exception:
            return None

    def _sync_live(self):
        if self.want_live and not self.live:
            self.warn = ""
            if self.test_src:
                self.cam = self._open_cam()
            elif self.pick_cam() is None:
                self.cam = None
                self.warn = "Nenhuma webcam ligada no Windows. Confira se ela esta conectada."
            else:
                self.cam = self._open_cam()
            if self.cam is None and not self.warn:
                self.warn = "webcam nao abriu: troque a camera nas configuracoes"
            self.vcam = None
            for attempt in ((1, 2) if not self.test_only else ()):
                try:
                    self.vcam = pyvirtualcam.Camera(width=self.out_size()[0], height=self.out_size()[1], fps=self.FPS,
                                                    backend=self.backend, fmt=pyvirtualcam.PixelFormat.BGR)
                    break
                except Exception as e:
                    print("[aviso] camera virtual:", e)
                    if attempt == 1 and is_admin() and register_vcam():
                        continue                      # registrou agora: tenta de novo
                    self.warn = ("camera virtual desligada: abra o Meikam como administrador"
                                 if not is_admin() else "camera virtual desligada")
            self.cam_released = False
            self.cam_frame = None
            self._cam_run = True
            self._cam_thread = threading.Thread(target=self._cam_loop, daemon=True)
            self._cam_thread.start()
            threading.Thread(target=self._seg_loop, daemon=True).start()
            self.live = True
        elif not self.want_live and self.live:
            if self.vcam is not None:
                try: self.vcam.close()
                except Exception: pass
            self.vcam = None
            self._cam_run = False
            if self._cam_thread:
                self._cam_thread.join(2)
            self.cam_frame = None
            self.live = False
            self.warn = ""
            self.stats = {"out": 0, "cam": 0, "seg": 0}
            self.cam_mask = None
            self.cam_mask_f = None
            self.seg_pair = None

    # ---- render ----
    # Qualidade original: cada camada e redimensionada UMA vez, direto do arquivo original
    # pro tamanho final. Se o tamanho final for igual ao original, vai pixel por pixel.
    @staticmethod
    def _resize(img, nw, nh, up_quality):
        h, w = img.shape[:2]
        if (nw, nh) == (w, h):
            return img
        if nw < w:
            it = cv2.INTER_AREA                      # reduzir: sem serrilhado
        else:
            it = cv2.INTER_LANCZOS4 if up_quality else cv2.INTER_CUBIC
        return cv2.resize(img, (nw, nh), interpolation=it)

    def _place(self, canvas, ly, rgb, alpha, fit, post_adjust, op=1.0):
        H, W = canvas.shape[:2]
        h, w = rgb.shape[:2]
        f = fit * ly.scale
        nw, nh = max(1, int(round(w * f))), max(1, int(round(h * f)))
        if abs(nw - w) <= 1 and abs(nh - h) <= 1:   # praticamente 1:1 -> original, sem reamostrar
            nw, nh = w, h
        if ly.kind == "camera":
            r = self._resize(rgb, nw, nh, False)
            a = self._resize(alpha, nw, nh, False) if alpha is not None else None
            if ly.flip:
                r = cv2.flip(r, 1); a = cv2.flip(a, 1) if a is not None else None
            a = apply_mask(ly, a, (nh, nw))
        else:
            key = (id(rgb), nw, nh, color_key(ly) if post_adjust else None,
                   json.dumps(ly.mask) if len(ly.mask) > 1 else "", ly.feather, ly.mask_inv, ly.flip)
            if ly._pc[0] == key:
                r, a = ly._pc[1]
            else:
                r = self._resize(rgb, nw, nh, ly.kind == "image")
                if post_adjust:
                    r = adjust(ly, r)
                a = self._resize(alpha, nw, nh, True) if alpha is not None else None
                if ly.flip:
                    r = cv2.flip(r, 1); a = cv2.flip(a, 1) if a is not None else None
                a = apply_mask(ly, a, (nh, nw))
                ly._pc = (key, (r, a))
        if ly.rot:                                           # girar (depois da mascara: a mascara gira junto)
            rk = (id(r), ly.rot)
            if ly.kind != "camera" and ly._rc is not None and ly._rc[0] == rk:
                r, a, nw, nh = ly._rc[1]
            else:
                r, a, nw, nh = rot_img(r, a, ly.rot)
                if ly.kind != "camera":
                    ly._rc = (rk, (r, a, nw, nh))
        if op < 0.999:                                       # fade: multiplica a opacidade
            a = np.full((nh, nw), int(round(255 * op)), np.uint8) if a is None else cv2.convertScaleAbs(a, alpha=op)
        x0 = int(round((ly.x + 0.5) * W - nw / 2)); y0 = int(round((ly.y + 0.5) * H - nh / 2))
        xa, ya, xb, yb = max(0, x0), max(0, y0), min(W, x0 + nw), min(H, y0 + nh)
        if xa >= xb or ya >= yb:
            return
        sx, sy = xa - x0, ya - y0
        src = r[sy:sy + yb - ya, sx:sx + xb - xa]
        if a is None:                                       # camada opaca: copia direto
            canvas[ya:yb, xa:xb] = src
            return
        wgt = a[sy:sy + yb - ya, sx:sx + xb - xa].astype(np.float32) * (1 / 255.0)
        roi = canvas[ya:yb, xa:xb]
        canvas[ya:yb, xa:xb] = cv2.blendLinear(np.ascontiguousarray(src), np.ascontiguousarray(roi), wgt, 1.0 - wgt)

    def _render_layer(self, ly, cam_frame, W, H):
        """devolve (imagem original, alpha ou None, fator pra caber na tela, ajustar cor depois?)"""
        if ly.kind == "camera":
            if cam_frame is None:
                if self.live or ly.front:
                    return None, None, 1, False
                ph = np.full((H, W, 3), 60, np.uint8)       # marcador da webcam (so no preview)
                sc = W / 1280
                cv2.putText(ph, "WEBCAM", (int(W / 2 - 120 * sc), int(H / 2 + 16 * sc)), cv2.FONT_HERSHEY_SIMPLEX,
                            1.7 * sc, (200, 200, 210), max(1, int(3 * sc)), cv2.LINE_AA)
                return ph, np.full((H, W), 70, np.uint8), 1.0, False
            cf = adjust(ly, cam_frame)
            mk = self._mk
            m = (((mk[1] if ly.front else mk[0]) if mk else (self.cam_mask_f if ly.front else self.cam_mask))
                 if ly.remove_bg else None)
            if ly.front and ly.showcut:                    # conferir o recorte: pinta de rosa
                cf = cv2.addWeighted(cf, 0.45, np.full_like(cf, (180, 40, 255)), 0.55, 0)
            if m is not None and m.shape[:2] != cam_frame.shape[:2]:
                m = None
            if ly.front and m is None:                     # recorte ainda nao saiu: nao cobre a cena com a webcam inteira
                return None, None, 1, False
            return cf, m, 1.0, False
        if ly.kind == "image":
            if ly.img is None:
                return None, None, 1, False
            ck = (color_key(ly), (ly.ck, tuple(ly.ckc or ()), ly.ckb, ly.ckw, ly.cks, ly.ckch, ly.cksf, ly.ckv) if ly.ck else None)
            if ly._fitc[0] != ck:                      # cor aplicada no original (uma vez)
                rgb0 = np.ascontiguousarray(ly.img[:, :, :3])
                a0 = None if ly.opaque else np.ascontiguousarray(ly.img[:, :, 3])
                if ly.ck:
                    rgb0, ak = chroma(rgb0, ly)
                    if ak is not None:
                        a0 = ak if a0 is None else np.minimum(a0, ak)
                    elif ly.ckv:
                        a0 = None
                ly._fitc = (ck, (adjust(ly, rgb0) if not ly.ckv else rgb0, a0))
            if ly.fit in ("stretch", "ext"):
                fk = (W, H, ly.fit, ly._fitc[0])
                if ly._fcache[3] != fk:
                    c0, a0 = ly._fitc[1]
                    ly._fcache = (None, None, (fit_canvas(ly.fit, c0, W, H), fit_canvas(ly.fit, a0, W, H) if a0 is not None else None), fk)
                return ly._fcache[2][0], ly._fcache[2][1], 1.0, False
            rgb, a = ly._fitc[1]
            h, w = rgb.shape[:2]
            return rgb, a, fit_factor(ly, w, h, W, H), False
        if ly.kind == "video":
            p = ly.player
            if p is None or p.frame is None:
                return None, None, 1, False
            if p.done_hide:                            # parada "esconder" chegou no comeco: some
                p.done_hide = False
                ly.set_visible(False); ly._ht = 0
                return None, None, 1, False
            if p.ended and not ly.loop and ly.trigger == "hotkey" and ly.visible:
                nxt = self.find(ly.then) if ly.then else None
                ly.set_visible(False)                  # terminou (o fade de saida ja aconteceu no fim do video)
                ly._ht = 0
                if nxt is not None and nxt is not ly and not nxt.off:
                    self.chain_to(nxt)                 # emenda: mostra a proxima na hora, sem fade
                return None, None, 1, False
            fr, fa = p.fa if p.fa[0] is not None else (p.frame, None)
            h, w = fr.shape[:2]
            al = fa if (ly.ck or p.apack) else None
            post = not (ly.ck and ly.ckv)
            if ly.fit in ("stretch", "ext"):
                fk = (W, H, ly.fit)
                c = ly._fcache
                if c[0] is not fr or c[1] is not al or c[3] != fk:
                    ly._fcache = (fr, al, (fit_canvas(ly.fit, fr, W, H), fit_canvas(ly.fit, al, W, H) if al is not None else None), fk)
                return ly._fcache[2][0], ly._fcache[2][1], 1.0, post
            return fr, al, fit_factor(ly, w, h, W, H), post   # cor ajustada depois de redimensionar (mais leve)
        return None, None, 1, False

    def out_size(self):
        """tamanho que vai pra camera virtual: o centro da cena 16:9, no formato do quadro do OmeTV"""
        ar = {"ometv": 1.2, "43": 4 / 3}.get(self.out)
        if not ar:
            return self.W, self.H
        return min(self.W, int(round(self.H * ar / 8)) * 8), self.H

    AM_PRESETS = {1: (40, 35, 35, 35), 2: (55, 50, 55, 50), 3: (67, 80, 75, 70)}

    def am_params(self):
        """(desfoque, granulado, cor lavada, compressao) de 0 a 100"""
        if self.amador == 4:
            return tuple(self.am_custom)
        return self.AM_PRESETS.get(self.amador, (0, 0, 0, 0))

    def amateur(self, img):
        """filtro "camera amadora": imagem de webcam barata (menos nitidez, cor lavada, granulado, compressao).
        Tudo feito numa copia pequena, entao quase nao pesa."""
        try:
            bl, gr, wa, jp = self.am_params()
            if not (bl or gr or wa or jp):
                return img
            H, W = img.shape[:2]
            k = max(0.2, 1 - bl / 100)
            sw, sh = max(64, int(W * k)) & ~1, max(48, int(H * k)) & ~1
            if getattr(self, "_amn", None) is None:          # granulado base (uma vez): 6 quadros em volta de 128
                rng = np.random.default_rng(7)
                z = rng.normal(0, 1, (6, 400, 480, 1)) + rng.normal(0, 0.35, (6, 400, 480, 3))
                self._amn = [np.clip(128 + 32 * f, 0, 255).astype(np.uint8) for f in z]
            am = self._am
            key = (bl, gr, wa, sw, sh)
            if am is None or am[0] != key:
                noise = am[1] if (am is not None and am[0][3:] == (sw, sh)) else \
                    [cv2.resize(n, (sw, sh), interpolation=cv2.INTER_NEAREST) for n in self._amn]
                w = wa / 100
                x = np.arange(256, dtype=np.float32) / 255.0
                base = 0.12 * w + (1 - 0.15 * w - 0.12 * w) * np.power(x, 1 + 0.12 * w)   # preto lavado, branco sem brilho
                b = np.clip(base * (1 - 0.09 * w) * 255, 0, 255).astype(np.uint8)        # meio amarelado (balanco de branco ruim)
                g = np.clip(base * (1 + 0.03 * w) * 255, 0, 255).astype(np.uint8)
                r = np.clip(base * (1 + 0.045 * w) * 255, 0, 255).astype(np.uint8)
                lut = np.dstack([b, g, r]).reshape(256, 1, 3)
                am = self._am = [key, noise, lut, 0, 0.3 * w, gr / 100 * 12 / 32]
            small = img if (sw, sh) == (W, H) else cv2.resize(img, (sw, sh), interpolation=cv2.INTER_AREA)
            if wa:
                small = cv2.LUT(small, am[2])
                gray = cv2.cvtColor(cv2.cvtColor(small, cv2.COLOR_BGR2GRAY), cv2.COLOR_GRAY2BGR)
                small = cv2.addWeighted(small, 1 - am[4], gray, am[4], 0)   # menos saturacao
            if am[5] > 0.01:
                am[3] = (am[3] + 1) % len(am[1])
                small = cv2.addWeighted(small, 1.0, am[1][am[3]], am[5], -128 * am[5])
            if jp:
                ok, buf = cv2.imencode(".jpg", small, [cv2.IMWRITE_JPEG_QUALITY, int(85 - 0.65 * jp)])
                if ok:
                    small = cv2.imdecode(buf, cv2.IMREAD_COLOR)
            return small if small.shape[:2] == (H, W) else cv2.resize(small, (W, H), interpolation=cv2.INTER_LINEAR)
        except Exception as e:
            print("[amador]", e)
            return img

    def compose(self, cam_frame, W, H):
        canvas = np.zeros((H, W, 3), np.uint8)
        with self.lock:
            order = list(self.layers)
        now = time.time()
        for ly in order:
            op = ly.opacity(now)
            if op is None:
                continue
            rgb, alpha, fit, post = self._render_layer(ly, cam_frame, W, H)
            if rgb is None:
                continue
            op2 = ly.opacity(now)                          # pode ter mudado (video terminou)
            if op2 is not None:
                op2 *= ly.alpha / 100.0                    # transparencia da camada
            if op2 is None or op2 <= 0.003:
                continue
            self._place(canvas, ly, rgb, alpha, fit, post, op2)
        return canvas

    def loop(self):
        nxt = time.time()
        last_pv = 0.0
        kicked = False
        t0, k = time.time(), 0
        while True:
            try:
                self._sync_live()
                W, H = self.W, self.H
                self.need_seg = any(l.kind == "camera" and l.remove_bg and l.visible for l in self.layers)
                cam_frame = self.cam_frame if self.live else None
                # "pessoa na frente": usa o MESMO quadro de onde saiu o recorte, senao o recorte fica atrasado em
                # relacao a imagem (a pessoa se mexe e o recorte vem depois). Igual ao filtro do OBS: o video atrasa
                # o tempo do recorte. So quando o recorte e rapido (<= 45 ms); mais lento que isso a imagem travaria,
                # entao o video fica em tempo real e o recorte e "empurrado" pro quadro atual pelo movimento (fluxo optico).
                sp, self._mk = self.seg_pair, None
                sync = (cam_frame is not None and sp is not None and sp[0] is not None and self.need_seg
                        and 0 < self.stats.get("seg", 999) <= 45 and any(l.front and l.visible for l in self.layers))
                if sync:
                    cam_frame, self._mk = sp[0], (sp[1], sp[2])
                elif (cam_frame is not None and sp is not None and sp[0] is not None and sp[2] is not None
                      and sp[0] is not cam_frame and any(l.front and l.visible for l in self.layers)):
                    mf = self._flow_mask(sp[0], sp[2], cam_frame)
                    if mf is not None:
                        self._mk = (sp[1], mf)
                self.stats["sync"] = bool(sync)
                if cam_frame is not None and cam_frame.shape[:2] != (H, W):
                    cam_frame = cv2.resize(cam_frame, (W, H))
                canvas = self.compose(cam_frame, W, H)
                if self.fade_prev is not None:          # transicao entre cenas (0.35s)
                    a = (time.time() - self.fade_t0) / 0.35
                    if a >= 1 or self.fade_prev.shape != canvas.shape:
                        self.fade_prev = None
                    else:
                        canvas = cv2.addWeighted(canvas, a, self.fade_prev, 1 - a, 0)
                        self.kick.set()
                self.last_canvas = canvas
                ow, oh = self.vcam.width if self.vcam is not None else self.out_size()[0], H
                x0 = max(0, (W - ow) // 2)
                if self.amador:                          # filtro so na parte que sai (o preview mostra igual)
                    canvas = canvas.copy()
                    canvas[:, x0:x0 + ow] = self.amateur(canvas[:, x0:x0 + ow])
                out = canvas if ow >= W else np.ascontiguousarray(canvas[:, x0:x0 + ow])
                if self.vcam is not None:
                    try:
                        self.vcam.send(out)
                    except Exception as e:
                        self.warn = "erro na camera virtual"
                        print("[aviso]", e)
                now = time.time()
                self.pv_canvas = canvas                     # o preview do painel e feito em outra thread (nao segura a camera)
                self.pv_evt.set()
                k += 1
                if now - t0 >= 1:
                    self.stats["out"] = k; k = 0; t0 = now
            except Exception as e:
                print("[erro motor]", e)
                time.sleep(0.2)
            step = 1.0 / (self.FPS if self.live else 24)
            nxt += step
            d = nxt - time.time()
            if d <= 0:
                nxt = time.time()                           # atrasou: nao acumula atraso
                d = 0
            kicked = self.kick.wait(d)
            if kicked:
                self.kick.clear()

    def _preview_loop(self):
        """JPEG do painel: menor e no maximo 20 fps quando ao vivo, pra sobrar processador pra camera"""
        last = 0.0
        while True:
            self.pv_evt.wait(); self.pv_evt.clear()
            c = self.pv_canvas
            if c is None:
                continue
            gap = (1 / 20) if self.live else (1 / 30)
            d = gap - (time.time() - last)
            if d > 0:
                time.sleep(d)
                c = self.pv_canvas
            last = time.time()
            try:
                H, W = c.shape[:2]
                mw = 1280 if self.live else 1600
                pv = c if W <= mw else cv2.resize(c, (mw, int(mw * H / W)), interpolation=cv2.INTER_AREA)
                ok, buf = cv2.imencode(".jpg", pv, [cv2.IMWRITE_JPEG_QUALITY, 82 if self.live else 90])
                if ok:
                    with self.jcond:
                        self.jpeg = buf.tobytes(); self.jpeg_n += 1
                        self.jcond.notify_all()
            except Exception as e:
                print("[preview]", e)

    def wait(self, cond, secs):
        end = time.time() + secs
        while time.time() < end and not cond():
            time.sleep(0.05)
        return cond()

try:
    with open(os.path.join(MIDIA, "biblioteca", "ligacoes.json"), encoding="utf-8") as _f:
        LIB_MAP.update(json.load(_f))
except Exception:
    pass
# ---------------- som dos videos pro OmeTV (via VB-Cable) ----------------
VBCABLE_URL = "https://vb-audio.com/Cable/"
try:
    import sounddevice as sd
except Exception:
    sd = None

def _decode_audio(path, sr=48000, max_s=900):
    """audio do arquivo -> array int16 (n, 2) a 48 kHz. None se o video nao tem som."""
    import av
    try:
        c = av.open(path)
    except Exception:
        return None
    try:
        st = next((x for x in c.streams if x.type == "audio"), None)
        if st is None:
            return None
        rs = av.AudioResampler(format="s16", layout="stereo", rate=sr)
        out, n = [], 0
        for fr in c.decode(st):
            for f in (rs.resample(fr) or []):
                a = f.to_ndarray()                       # s16 packed: (1, n*2)
                out.append(a.reshape(-1, 2)); n += a.shape[1] // 2
            if n > sr * max_s:
                break
        for f in (rs.resample(None) or []):
            a = f.to_ndarray(); out.append(a.reshape(-1, 2))
        return np.ascontiguousarray(np.concatenate(out)) if out else None
    except Exception as e:
        print("[audio] nao li o som de", os.path.basename(path), e)
        return None
    finally:
        c.close()


class AudioOut:
    """toca o som dos videos que estao aparecendo na 'CABLE Input' (o microfone do OmeTV = 'CABLE Output')"""
    SR = 48000

    def __init__(self, eng):
        self.eng = eng
        self.on = False
        self.mon = True                 # tambem ouvir nas suas caixas / fone
        self.vol = 100                  # volume geral (0..200)
        self.tracks = {}                # id da camada -> {"path", "data" (None = sem som), "state", "cur", "was"}
        self.cable = None               # (indice, nome) da CABLE Input
        self.st = None; self.st_mon = None
        self.q = None
        self.err = ""
        self._lock = threading.Lock()
        threading.Thread(target=self._loader, daemon=True).start()

    # --- dispositivos
    def find_cable(self):
        if sd is None:
            return None
        try:
            best = None
            for i, d in enumerate(sd.query_devices()):
                nm = d.get("name", "")
                if d.get("max_output_channels", 0) > 0 and nm.lower().startswith("cable input"):
                    api = sd.query_hostapis(d["hostapi"])["name"]
                    pr = 0 if "MME" in api else 1 if "WASAPI" in api else 2
                    if best is None or pr < best[0]:
                        best = (pr, i, nm)
            return (best[1], best[2]) if best else None
        except Exception as e:
            self.err = str(e); return None

    def info(self):
        c = self.find_cable()
        return {"lib": sd is not None, "cable": bool(c), "cable_name": c[1] if c else "", "on": self.on, "mon": self.mon,
                "vol": self.vol, "running": self.st is not None, "err": self.err, "url": VBCABLE_URL}

    # --- ligar / desligar
    def start(self):
        self.stop()
        self.err = ""
        if sd is None:
            self.err = "biblioteca de som ausente"; return False
        c = self.find_cable()
        if not c:
            self.err = "VB-Cable nao encontrado"; return False
        import collections
        self.q = collections.deque(maxlen=6)
        try:
            self.st = sd.OutputStream(samplerate=self.SR, channels=2, dtype="int16", device=c[0], blocksize=1024, latency="low", callback=self._cb)
            self.st.start()
            self.cable = c
        except Exception as e:
            self.st = None; self.err = "nao abri o cabo: %s" % e
            print("[audio]", self.err); return False
        if self.mon:
            try:
                self.st_mon = sd.OutputStream(samplerate=self.SR, channels=2, dtype="int16", blocksize=1024, latency="low", callback=self._cb_mon)
                self.st_mon.start()
            except Exception as e:
                self.st_mon = None; print("[audio] sem retorno nas caixas:", e)
        print("[audio] som ligado em", c[1])
        return True

    def stop(self):
        for a in ("st", "st_mon"):
            x = getattr(self, a)
            setattr(self, a, None)
            if x is not None:
                try:
                    x.stop(); x.close()
                except Exception:
                    pass

    def set(self, on=None, mon=None, vol=None):
        if vol is not None:
            self.vol = max(0, min(int(vol), 200))
        if mon is not None and bool(mon) != self.mon:
            self.mon = bool(mon)
            if self.st is not None:
                self.start()
        if on is not None:
            self.on = bool(on)
            if self.on:
                self.start()
            else:
                self.stop()
        return self.info()

    def tick(self):
        """chamado de vez em quando: se o cabo foi instalado/removido, liga/desliga o fluxo"""
        if self.on and self.st is None and self.find_cable():
            self.start()

    # --- leitura dos sons (fundo)
    def _loader(self):
        while True:
            time.sleep(0.7)
            try:
                if not self.on:
                    continue
                self.tick()
                for sc in list(self.eng.scenes):
                    for ly in sc["layers"]:
                        if ly.kind != "video" or not ly.path:
                            continue
                        t = self.tracks.get(ly.id)
                        if t and t["path"] == ly.path:
                            continue
                        t = self.tracks[ly.id] = {"path": ly.path, "data": None, "cur": 0, "was": False}
                        t["data"] = _decode_audio(ly.path, self.SR)
            except Exception as e:
                print("[audio] leitura:", e)

    # --- mistura
    def _mix(self, frames):
        mix = np.zeros((frames, 2), np.int32)
        g0 = self.vol / 100.0
        for ly in self.eng.layers:
            if ly.kind != "video" or ly.player is None:
                continue
            t = self.tracks.get(ly.id)
            if not t or t["data"] is None or t["path"] != ly.path:
                continue
            p = ly.player
            ok = (ly.visible and not ly.off and p.playing and not p.hold and not p.ended and not p.parked and p.goal is None)
            if not ok:
                t["was"] = False; continue
            data = t["data"]
            target = int(p.pos * self.SR)
            if not t["was"] or abs(t["cur"] - target) > 0.15 * self.SR:
                t["cur"] = target
            t["was"] = True
            a = t["cur"]
            if a >= len(data):
                continue
            ch = data[a:a + frames]
            gain = g0 * ly.vol / 100.0
            mix[:len(ch)] += (ch * gain).astype(np.int32)
            t["cur"] = a + frames
        return np.clip(mix, -32768, 32767).astype(np.int16)

    def _cb(self, out, frames, ti, status):
        try:
            m = self._mix(frames)
        except Exception:
            m = np.zeros((frames, 2), np.int16)
        out[:] = m
        if self.st_mon is not None and self.q is not None:
            self.q.append(m)

    def _cb_mon(self, out, frames, ti, status):
        try:
            m = self.q.popleft() if self.q else None
        except Exception:
            m = None
        if m is None or len(m) != frames:
            out[:] = 0
        else:
            out[:] = m

ENG = Engine()

# ---------------- app web -------------------------------------------------------
app = Flask(__name__, static_folder=None)

def L(lid):
    return ENG.find(lid)

ALLOWED = {"https://artmerico.github.io"}
def origin_ok(o):
    return o in ALLOWED or bool(re.match(r"^https?://(127\.0\.0\.1|localhost)(:\d+)?$", o or ""))

@app.before_request
def guard():
    o = request.headers.get("Origin")
    if request.method == "OPTIONS":
        return Response(status=204)
    if request.method == "POST" and o and not origin_ok(o):
        return Response("origem bloqueada", status=403)

@app.after_request
def cors(r):
    o = request.headers.get("Origin")
    if o and origin_ok(o):
        r.headers["Access-Control-Allow-Origin"] = o
        r.headers["Vary"] = "Origin"
        r.headers["Access-Control-Allow-Methods"] = "GET, POST, OPTIONS"
        r.headers["Access-Control-Allow-Headers"] = "Content-Type"
        r.headers["Access-Control-Allow-Private-Network"] = "true"
        r.headers["Access-Control-Expose-Headers"] = "X-N"
        r.headers["Access-Control-Max-Age"] = "600"
    return r

@app.route("/")
def index():
    return send_from_directory(os.path.join(RES, "web"), "index.html")


GUIA_HTML = """<!doctype html><html lang="pt-br"><head><meta charset="utf-8"><title>Meikam · Teclas</title>
<link href="https://fonts.googleapis.com/css2?family=Ubuntu:wght@500;700&display=swap" rel="stylesheet">
<style>
*{box-sizing:border-box}body{margin:0;background:#0d0f0c;color:#eef2e6;font-family:Ubuntu,system-ui,sans-serif;padding:22px}
h1{margin:0 0 4px;font-size:26px}h1 b{color:#c3f02b}.sub{color:#8d957f;font-size:14px;margin-bottom:18px}
.g{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:12px}
.c{display:flex;gap:14px;align-items:center;background:#171a14;border:1px solid #262b20;border-radius:14px;padding:12px}
.c.vis{border-color:#c3f02b;box-shadow:0 0 0 2px #c3f02b55}
.im{width:84px;height:68px;border-radius:9px;background:#22261d center/cover no-repeat;flex:none}
.t{flex:1;min-width:0}.n{font-size:18px;font-weight:700;line-height:1.15}.d{color:#8d957f;font-size:13px;margin-top:3px}
.k{display:flex;flex-wrap:wrap;gap:6px;margin-top:7px}
kbd{font:700 20px Ubuntu,sans-serif;background:#c3f02b;color:#0d0f0c;border-radius:8px;padding:3px 11px;min-width:34px;text-align:center}
kbd.s{background:#2c3224;color:#eef2e6;font-size:15px}.auto{color:#ffcf5c;font-size:13px;margin-top:6px}
.sc{margin:22px 0 10px;font-size:15px;color:#8d957f}.off{opacity:.35}.err{color:#ff7a6b}
</style></head><body>
<h1>Meikam · <b>teclas</b></h1><div class="sub" id="sub">carregando…</div>
<div class="g" id="g"></div><div class="sc" id="sct"></div><div class="g" id="sc"></div>
<script>
const LIB='https://artmerico.github.io/Meikod/meikam/lib/';let lib={};
let libOk=false;fetch(LIB+'biblioteca.json?t='+Date.now()).then(r=>r.json()).then(d=>{(d.items||[]).forEach(i=>lib[i.id]=i);libOk=true;tick()}).catch(()=>{libOk=true});
const esc=s=>String(s||'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const kl=k=>{k=String(k||'');const m={space:'Espaço',up:'↑',down:'↓',left:'←',right:'→',enter:'Enter',esc:'Esc'};return k.split('+').map(x=>m[x]||(x.length===1?x.toUpperCase():x.toUpperCase())).join(' + ')};
const mmss=t=>{t=Math.max(0,Math.round(t));const h=Math.floor(t/3600),m=Math.floor(t%3600/60),s=t%60;return (h?h+'h ':'')+String(m).padStart(2,'0')+':'+String(s).padStart(2,'0')};
function nome(l){const i=lib[l.lib];if(!i)return l.name;const g=i.group||'';return g&&!i.name.toLowerCase().includes(g.toLowerCase())?g+' · '+i.name:i.name}
async function tick(){
 let s;try{s=await (await fetch('/api/state')).json()}catch(e){document.getElementById('sub').innerHTML='<span class=err>Meikam fechado</span>';return}
 if(!libOk)return;const ls=(s.layers||[]).filter(l=>!(lib[l.lib]&&lib[l.lib].hidden)&&!l.secret&&l.trigger==='hotkey'&&(l.hotkey||(l.stops||[]).some(x=>x.k)||l.ome_min>0)).reverse();
 document.getElementById('sub').textContent=(s.have_kb&&s.admin?'Teclas funcionam com qualquer janela na frente (OmeTV inclusive).':'Abra o Meikam como administrador pra tecla funcionar com o OmeTV na frente.')+(s.live?'':' · câmera desligada');
 document.getElementById('g').innerHTML=ls.map(l=>{const i=lib[l.lib];const th=i&&i.thumb?LIB+i.thumb:'';
  let k='';if(l.hotkey)k+='<kbd>'+esc(kl(l.hotkey))+'</kbd>';(l.stops||[]).forEach((st,j)=>{if(st.k)k+='<kbd class=s>'+esc(kl(st.k))+'</kbd>'});
  let a='';if(l.ome_min>0){a='<div class=auto>Aparece sozinho '+(l.ome_min>=60?Math.floor(l.ome_min/60)+'h'+(l.ome_min%60?String(l.ome_min%60).padStart(2,'0'):''):l.ome_min+' min')+' depois de ligar o OmeTV';
   if(s.ome_el>=0)a+=s.ome_el>=l.ome_min*60?' (já foi)':' · faltam <b>'+mmss(l.ome_min*60-s.ome_el)+'</b>';a+='</div>'}
  const st=(l.stops||[]).filter(x=>x.k).length?'<div class=d>teclas cinza: paradas do vídeo (a última some)</div>':'';
  const dl=l.delay>0?'<div class=d>aparece '+(+l.delay).toFixed(1).replace('.0','')+'s depois da tecla</div>':'';
  return '<div class="c'+(l.visible?' vis':'')+(l.off?' off':'')+'"><div class=im style="background-image:url(\\''+th+'\\')"></div><div class=t><div class=n>'+esc(nome(l))+'</div>'+(k?'<div class=k>'+k+'</div>':'')+dl+st+a+'</div></div>'}).join('')||'<div class=d>Nenhuma camada com tecla nesta cena.</div>';
 const sc=(s.scenes||[]).filter(x=>x.hotkey);document.getElementById('sct').textContent=sc.length?'Cenas':'';
 document.getElementById('sc').innerHTML=sc.map(x=>'<div class=c><div class=t><div class=n>'+esc(x.name)+'</div><div class=k><kbd>'+esc(kl(x.hotkey))+'</kbd></div></div></div>').join('');
}
tick();setInterval(tick,1500);
</script></body></html>"""

@app.route("/guia")
def guia():
    """guia das teclas pro streamer deixar aberto em outra tela"""
    return Response(GUIA_HTML, mimetype="text/html")

@app.route("/favicon.ico")
def favicon():
    return Response(status=204)

@app.route("/meikam-ui.js")
def ui_js():
    return send_from_directory(os.path.join(RES, "web"), "meikam-ui.js")

@app.route("/api/state")
def state():
    status = ("ao vivo" if ENG.live else "desligado")
    return jsonify({"layers": [l.to_dict(ENG.W, ENG.H) for l in ENG.layers],
                    "scenes": [{"id": sc["id"], "name": sc["name"], "hotkey": sc["hotkey"], "n": len(sc["layers"])} for sc in ENG.scenes],
                    "scene": ENG.cur["id"],
                    "live": ENG.live, "status": status, "warn": ENG.warn,
                    "W": ENG.W, "H": ENG.H, "fps": ENG.FPS, "cam_index": ENG.cam_index, "cam_name": ENG.cam_name, "cam_names": ENG.cam_names,
                    "mirror": ENG.mirror, "amador": ENG.amador, "am": list(ENG.am_params()), "out": ENG.out, "ow": ENG.out_size()[0], "have_kb": HAVE_KB, "admin": is_admin(),
                    "pnp_id": ENG.pnp_id, "rec": round(time.time() - ENG.rec["t0"], 1) if ENG.rec else None, "ometv": ENG.ometv, "ome_el": round(time.time() - ENG.ome_t0) if ENG.ome_t0 else -1, "ometv_left": max(0, round(ENG.ometv_until - time.time())) if ENG.ometv_until else 0, "port": PORT, "stats": ENG.stats,
                    "cam_info": ENG.cam_info, "exp_manual": ENG.exp_manual, "exp": ENG.exp,
                    "plate": ENG.plate is not None, "plate_t": int(ENG.plate_t), "test_src": os.path.basename(ENG.test_src), "test_only": bool(ENG.test_only), "upd": UPD,
                    "engine": "meikam", "version": VERSION, "vcam": VCAM_NAME})

@app.route("/api/live", methods=["POST"])
def live():
    on = bool((request.json or {}).get("on"))
    if not on and ENG.ometv:
        ometv_off()
    if ENG.test_only:                    # estava so testando com video: desliga o teste
        ENG.set_test_src("")
        ENG.test_only = False
        ENG.want_live = False
        ENG.wait(lambda: not ENG.live, 10)
    ENG.want_live = on
    ENG.wait(lambda: ENG.live == on, 20)
    return jsonify(ok=True, live=ENG.live, warn=ENG.warn)

@app.route("/api/audio", methods=["GET", "POST"])
def api_audio():
    a = ENG.audio
    if request.method == "POST":
        d = request.get_json(force=True, silent=True) or {}
        if d.get("open"):
            try:
                webbrowser.open(VBCABLE_URL)
            except Exception:
                pass
        r = a.set(on=d.get("on"), mon=d.get("mon"), vol=d.get("vol"))
        if any(k in d for k in ("on", "mon", "vol")):
            ENG.save_scene()
        return jsonify(ok=True, **r)
    return jsonify(ok=True, **a.info())


@app.route("/api/settings", methods=["POST"])
def settings():
    d = request.json or {}
    new = dict(W=int(d.get("W", ENG.W)), H=int(d.get("H", ENG.H)), FPS=60 if int(d.get("fps", ENG.FPS)) >= 45 else 30,
               cam_index=int(d.get("cam_index", ENG.cam_index)),
               out=d.get("out") if d.get("out") in ("ometv", "43", "full") else ENG.out)
    restart = ENG.live and any(getattr(ENG, k) != v for k, v in new.items())
    if restart:
        ENG.want_live = False
        ENG.wait(lambda: not ENG.live, 5)
    if new["cam_index"] != ENG.cam_index or "cam_index" in d:
        nm = ENG.cam_names[new["cam_index"]] if new["cam_index"] < len(ENG.cam_names) else ""
        ENG.cam_name = nm
    for k, v in new.items():
        setattr(ENG, k, v)
    ENG.mirror = bool(d.get("mirror", ENG.mirror))
    if "amador" in d:
        ENG.amador = max(0, min(4, int(d.get("amador") or 0)))
    if isinstance(d.get("am"), list) and len(d["am"]) == 4:
        ENG.am_custom = [max(0, min(100, int(v))) for v in d["am"]]
        ENG.amador = 4
    if "exp_manual" in d or "exp" in d:
        ENG.exp_manual = bool(d.get("exp_manual", ENG.exp_manual))
        ENG.exp = int(d.get("exp", ENG.exp))
        ENG.cam_cmd2 = "exposure"
    if "pnp_id" in d:
        ENG.pnp_id = d["pnp_id"] or ""
    ENG.save_scene()
    if restart:
        ENG.want_live = True
        ENG.wait(lambda: ENG.live, 8)
    return jsonify(ok=True)

def to_packed_alpha(path):
    """webm/mov COM transparencia -> .alpha.mp4 (imagem em cima, transparencia embaixo), que o Meikam toca.
    Sem transparencia (ou sem o conversor) devolve None e o arquivo fica como esta."""
    try:
        import av
    except Exception:
        return None
    try:
        src = av.open(path)
        st = src.streams.video[0]
        name = st.codec_context.name
        pf = str(st.codec_context.format.name if st.codec_context.format else "")
        alpha_tag = str((st.metadata or {}).get("alpha_mode", (st.metadata or {}).get("ALPHA_MODE", ""))) == "1"
        if name in ("vp8", "vp9"):
            if not alpha_tag:
                src.close(); return None
            dec = av.CodecContext.create("libvpx-vp9" if name == "vp9" else "libvpx", "r")
            if st.codec_context.extradata:
                dec.extradata = st.codec_context.extradata
            def frames():
                for pkt in src.demux(st):
                    for f in dec.decode(pkt):
                        yield f
        else:
            if not any(k in pf for k in ("yuva", "rgba", "bgra", "argb", "abgr", "ya")):
                src.close(); return None
            def frames():
                for f in src.decode(st):
                    yield f
        fps = st.average_rate or st.guessed_rate or 30
        out_path = os.path.splitext(path)[0] + ".alpha.mp4"
        out = None; ost = None; seen_alpha = False; n = 0; premul = None
        for f in frames():
            a = f.to_ndarray(format="bgra")
            if n == 0 and int(a[:, :, 3].min()) >= 250:
                # 1o quadro sem nada transparente: confere mais alguns antes de desistir
                pass
            seen_alpha = seen_alpha or int(a[:, :, 3].min()) < 250
            h, w = a.shape[:2]; W2, H2 = w - w % 2, h - h % 2
            a = a[:H2, :W2]
            al = a[:, :, 3]
            col = a[:, :, :3].copy(); col[al == 0] = 0
            if premul is None:
                # After Effects exporta "premultiplicado" (cor ja escurecida pela transparencia): a borda suave
                # ficaria escura. Detecta (cor nunca passa da transparencia) e desfaz.
                m = (al > 8) & (al < 245)
                if int(m.sum()) > 400:
                    premul = bool((col[m].max(axis=1).astype(np.int16) <= al[m].astype(np.int16) + 3).mean() > 0.97)
            if premul:
                m = (al > 0) & (al < 255)
                if m.any():
                    col[m] = np.clip(col[m].astype(np.float32) * (255.0 / al[m, None].astype(np.float32)), 0, 255).astype(np.uint8)
            packed = np.vstack([col, cv2.cvtColor(al, cv2.COLOR_GRAY2BGR)])
            if out is None:
                out = av.open(out_path, "w")
                ost = out.add_stream("libx264", rate=fps)
                ost.width, ost.height, ost.pix_fmt = W2, H2 * 2, "yuv420p"
                ost.options = {"crf": "15", "preset": "medium"}
            for pk in ost.encode(av.VideoFrame.from_ndarray(packed, format="bgr24")):
                out.mux(pk)
            n += 1
            if n == 30 and not seen_alpha:     # 30 quadros e nada transparente: nao e video com fundo transparente
                break
        if out is not None:
            for pk in ost.encode():
                out.mux(pk)
            out.close()
        src.close()
        if not seen_alpha or n == 0:
            try: os.remove(out_path)
            except Exception: pass
            return None
        print("[video] transparencia convertida:", os.path.basename(out_path))
        return out_path
    except Exception as e:
        print("[aviso] nao deu pra converter a transparencia:", e)
        return None

@app.route("/api/upload", methods=["POST"])
def upload():
    ids = []
    for f in request.files.getlist("file"):
        name = os.path.basename(f.filename or "arquivo")
        base, ext = os.path.splitext(name)
        dst = os.path.join(MIDIA, name); n = 2
        while os.path.exists(dst):
            dst = os.path.join(MIDIA, "%s_%d%s" % (base, n, ext)); n += 1
        f.save(dst)
        kind = "video" if ext.lower() in VIDEO_EXT else "image"
        if ext.lower() in (".webm", ".mov", ".mkv"):           # video com fundo transparente: vira .alpha.mp4
            pk = to_packed_alpha(dst)
            if pk:
                dst = pk
        ids.append(ENG.add_layer(kind, base, dst).id)
    return jsonify(ok=True, ids=ids)

LIB_PREFIX = os.environ.get("MEIKAM_LIB_PREFIX") or "https://artmerico.github.io/Meikod/meikam/lib/"
GER_PREFIX = "https://gerador.meikam.workers.dev/lib/"          # biblioteca do site gerador (videos que os amigos publicam)

def lib_fetch(url):
    """baixa um arquivo da biblioteca (uma vez so). devolve (caminho, erro)"""
    pre = next((p for p in (LIB_PREFIX, GER_PREFIX) if p.startswith("https://") and url.startswith(p)), None)
    if not pre or ".." in url:
        return None, "endereco da biblioteca invalido"
    fn = ("ger_" if pre == GER_PREFIX else "") + re.sub(r"[^A-Za-z0-9._-]", "_", url[len(pre):])
    libdir = os.path.join(MIDIA, "biblioteca")
    os.makedirs(libdir, exist_ok=True)
    dst = os.path.join(libdir, fn)
    if not os.path.exists(dst):
        try:
            import urllib.request
            tmp = dst + ".part"
            with urllib.request.urlopen(url, timeout=60) as r, open(tmp, "wb") as f:
                total = 0
                while True:
                    b = r.read(1 << 16)
                    if not b:
                        break
                    total += len(b)
                    if total > 400 * 1024 * 1024:
                        raise ValueError("arquivo grande demais")
                    f.write(b)
            os.replace(tmp, dst)
        except Exception as e:
            return None, "nao consegui baixar: %s" % str(e)[:80]
    return dst, None

LIB_PROPS = ("trigger", "loop", "fin", "fout", "hotkey", "delay", "ome_min", "op", "excl", "folder", "mlink", "rot", "stops", "x", "y", "scale", "ck", "ckc", "ckb", "ckw", "cks", "ckch", "cksf") + MASK_KEYS

def lib_dir():
    d = os.path.join(MIDIA, "biblioteca"); os.makedirs(d, exist_ok=True); return d

def local_masks():
    try:
        with open(os.path.join(lib_dir(), "mascaras.json"), encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return {}

def lib_props(ref, props):
    """props do item + mascara salva neste PC (a mais nova ganha da que veio da internet)"""
    props = {k: v for k, v in (props or {}).items() if k in LIB_PROPS}
    m = local_masks().get(str(props.get("mlink") or ref or ""))
    if m:
        props.update({k: m[k] for k in MASK_KEYS if k in m})
    return props

def repo_lib():
    """no PC de quem monta a biblioteca: o biblioteca.json do repositorio (GitHub Desktop)"""
    h = os.path.expanduser("~")
    cands = [os.environ.get("MEIKAM_REPO", "")] + [os.path.join(h, *a, "GitHub", "Meikod") for a in
             (("Documents",), ("Documentos",), ("OneDrive", "Documents"), ("OneDrive", "Documentos"), ())]
    for c in cands:
        f = os.path.join(c, "meikam", "lib", "biblioteca.json") if c else ""
        if f and os.path.isfile(f):
            return f
    return None

def lib_tag_all():
    with ENG.lock:
        for ly in ENG.layers:
            lib_tag(ly)

@app.route("/api/layer/<lid>/stop", methods=["POST"])
def layer_stop(lid):
    ENG.stop_go(lid, int((request.json or {}).get("i", 0)))
    return jsonify(ok=True)

@app.route("/api/layer/<lid>/pick", methods=["POST"])
def layer_pick(lid):
    """conta-gotas do fundo verde: pega a cor no ponto (u,v 0..1 da camada)"""
    ly = ENG.find(lid)
    d = request.json or {}
    if not ly:
        return jsonify(ok=False)
    src = ly.player.raw if ly.player is not None else (ly.img[:, :, :3] if ly.img is not None else None)
    if src is None:
        return jsonify(ok=False, msg="sem imagem ainda")
    u, v = float(d.get("u", 0.5)), float(d.get("v", 0.5))
    if ly.flip:
        u = 1.0 - u
    h, w = src.shape[:2]
    x, y = int(min(max(u, 0), 0.999) * w), int(min(max(v, 0), 0.999) * h)
    r = max(2, min(w, h) // 200)
    patch = src[max(0, y - r):y + r + 1, max(0, x - r):x + r + 1].reshape(-1, 3)
    c = [int(q) for q in np.median(patch, 0)]
    ENG.update_layer(lid, {"ck": True, "ckc": c})
    return jsonify(ok=True, c=c)

@app.route("/api/front", methods=["POST"])
def api_front():
    ly = ENG.make_front(str((request.json or {}).get("id", "")))
    return jsonify(ok=bool(ly), id=ly.id if ly else None)

@app.route("/api/plate", methods=["POST"])
def api_plate():
    if (request.json or {}).get("clear"):
        ENG.clear_plate(); return jsonify(ok=True)
    if not ENG.shoot_plate():
        return jsonify(ok=False, msg="ligue a câmera primeiro")
    return jsonify(ok=True)

@app.route("/api/testsrc", methods=["POST"])
def api_testsrc():
    """video no lugar da webcam, pra testar como fica (ex: trecho da live). Sem arquivo = volta pra webcam."""
    f = request.files.get("file")
    if f is None:
        ENG.set_test_src("")
        if ENG.test_only:                # tinha ligado so pro teste: desliga
            ENG.test_only = False
            ENG.want_live = False
        return jsonify(ok=True, test="")
    name = re.sub(r"[^A-Za-z0-9._-]", "_", os.path.basename(f.filename or "teste.mp4"))[-80:]
    try:
        # pasta SEM acento (o OpenCV nao abre video com acento no caminho, ex: C:\Users\Matheus Américo)
        d = os.path.join(os.environ.get("PUBLIC") or tempfile.gettempdir(), "Meikam_media", "teste")
        os.makedirs(d, exist_ok=True)
        dst = os.path.join(d, name); f.save(dst)
        if not dst.isascii():
            dst = ascii_media(dst)
        c = cv2.VideoCapture(dst); ok = c.isOpened() and c.read()[0]; c.release()
    except Exception as e:
        print("[aviso] video de teste:", e)
        return jsonify(ok=False, msg="erro ao abrir o vídeo: %s" % str(e)[:120])
    if not ok:
        return jsonify(ok=False, msg="não consegui ler esse vídeo (tente um .mp4 H.264)")
    ENG.set_test_src(dst)
    if not ENG.live:                     # testa sem ligar a webcam nem a camera virtual
        ENG.test_only = True
        ENG.want_live = True
    return jsonify(ok=True, test=name)

@app.route("/api/plate_url", methods=["POST"])
def api_plate_url():
    """usa uma foto da biblioteca como sala vazia"""
    path, err = lib_fetch((request.get_json(force=True, silent=True) or {}).get("url", ""))
    if err:
        return jsonify(ok=False, msg=err)
    img = cv2.imdecode(np.fromfile(path, np.uint8), cv2.IMREAD_COLOR)
    if img is None:
        return jsonify(ok=False, msg="não consegui abrir essa imagem")
    return jsonify(ok=bool(ENG.plate_from_image(img)))

@app.route("/api/plate_img", methods=["POST"])
def api_plate_img():
    """usa uma imagem (foto da sala vazia) como sala vazia"""
    f = request.files.get("file")
    if f is None:
        return jsonify(ok=False, msg="sem imagem")
    data = np.frombuffer(f.read(), np.uint8)
    img = cv2.imdecode(data, cv2.IMREAD_COLOR)
    if img is None:
        return jsonify(ok=False, msg="não consegui abrir essa imagem")
    return jsonify(ok=bool(ENG.plate_from_image(img)))

@app.route("/api/lib_link", methods=["POST"])
def lib_link():
    """a UI manda arquivo -> item da biblioteca, pra ligar as mascaras de camadas antigas"""
    m = (request.json or {}).get("map") or {}
    LIB_MAP.clear()
    LIB_MAP.update({str(k)[:120]: {"lib": str(v.get("lib", ""))[:60], "mlink": str(v.get("mlink", ""))[:40]}
                    for k, v in m.items() if isinstance(v, dict)})
    try:
        with open(os.path.join(lib_dir(), "ligacoes.json"), "w", encoding="utf-8") as f:
            json.dump(LIB_MAP, f)
    except Exception:
        pass
    lib_tag_all()
    return jsonify(ok=True)

@app.route("/api/lib_mask", methods=["POST"])
def lib_mask():
    """salva a mascara da camada na biblioteca: neste PC e, se achar o repositorio, no biblioteca.json dele"""
    ly = ENG.find(str((request.json or {}).get("id", "")))
    if not ly:
        return jsonify(ok=False, msg="camada não encontrada")
    key = ly.mlink or ly.lib
    if not key:
        return jsonify(ok=False, msg="essa camada não veio da biblioteca")
    m = mask_of(ly)
    has = len(ly.mask) > 1
    allm = local_masks()
    allm[key] = m
    with open(os.path.join(lib_dir(), "mascaras.json"), "w", encoding="utf-8") as f:
        json.dump(allm, f)
    repo, n = repo_lib(), 0
    if repo:
        try:
            with open(repo, encoding="utf-8") as f:
                j = json.load(f)
            for it in j.get("items", []):
                pr = it.get("props") or {}
                if it.get("id") == ly.lib or (ly.mlink and pr.get("mlink") == ly.mlink):
                    for k in MASK_KEYS:
                        pr.pop(k, None)
                    if has:
                        pr.update(m)
                    it["props"] = pr; n += 1
            if n:
                with open(repo, "w", encoding="utf-8") as f:
                    f.write(json.dumps(j, indent=1, ensure_ascii=False))
        except Exception as e:
            return jsonify(ok=True, repo=None, msg="salvei neste PC, mas não no repositório: %s" % str(e)[:80])
    return jsonify(ok=True, repo=repo if n else None, n=n, mates=sum(1 for o in ENG.layers if ly.mlink and o.mlink == ly.mlink))

@app.route("/api/lib_pack", methods=["POST"])
def lib_pack():
    """adiciona varias camadas de uma vez, ja configuradas (teclas, grupos, emendas). lista: de tras pra frente"""
    d = request.json or {}
    its = d.get("items") or []
    paths = []
    for it in its:
        dst, err = lib_fetch(str(it.get("url", "")))
        if err:
            return jsonify(ok=False, msg=err)
        paths.append(dst)
    if not paths:
        return jsonify(ok=False, msg="pacote vazio")
    ENG.remember()
    ENG._hold += 1
    used = {l.hotkey for l in ENG.layers if l.hotkey} | {sc["hotkey"] for sc in ENG.scenes if sc["hotkey"]}
    refs, new, clash = {}, [], []
    try:
        for it, dst in zip(its, paths):
            kind = "video" if os.path.splitext(dst)[1].lower() in VIDEO_EXT else "image"
            ly = ENG.add_layer(kind, str(it.get("name") or "")[:60], dst)
            props = lib_props(it.get("ref"), it.get("props"))
            hk = str(props.get("hotkey", "")).lower()
            if hk and hk in used:
                clash.append(hk); props["hotkey"] = ""
            elif hk:
                used.add(hk)
            ly.lib = str(it.get("ref") or "")[:60]
            ENG.update_layer(ly.id, props)
            refs[str(it.get("ref") or ly.id)] = ly
            new.append(ly)
        for it, ly in zip(its, new):
            t = it.get("then")
            if t and str(t) in refs:
                ly.then = refs[str(t)].id
        ids = [l.id for l in new]
        rest = [l.id for l in ENG.layers if l.id not in ids]
        ENG.reorder(rest + ids)                          # o pacote vai pra cima da webcam (abaixo da "pessoa na frente"), na ordem certa
        for ly in new:
            if ly.visible:
                ENG.solo(ly)
    finally:
        ENG._hold -= 1
    ENG.rebind_hotkeys(); ENG.save_scene()
    return jsonify(ok=True, ids=ids, clash=clash)

@app.route("/api/lib_add", methods=["POST"])
def lib_add():
    d = request.json or {}
    url = str(d.get("url", ""))
    name = str(d.get("name") or os.path.basename(url))[:60]
    dst, err = lib_fetch(url)
    if err:
        return jsonify(ok=False, msg=err)
    kind = "video" if os.path.splitext(dst)[1].lower() in VIDEO_EXT else "image"
    ly = ENG.add_layer(kind, name, dst)
    ENG._hold += 1                                       # o resto faz parte do mesmo passo de desfazer
    try:
        ly.lib = str(d.get("lib") or "")[:60]
        props = lib_props(ly.lib, d.get("props"))
        if props:
            ENG.update_layer(ly.id, props)
        mates = ly.folder and any(o.folder == ly.folder and o is not ly for o in ENG.layers)
        if d.get("bottom") and not mates:                # fundo: vai pra tras de tudo (se a pasta ja existe, fica junto dela)
            ENG.reorder([ly.id] + [l.id for l in ENG.layers if l.id != ly.id])
        elif not mates:                                  # o resto entra por cima da webcam (abaixo da "pessoa na frente")
            ENG.reorder([l.id for l in ENG.layers if l.id != ly.id] + [ly.id])
        if ly.visible:
            ENG.solo(ly)
    finally:
        ENG._hold -= 1
    return jsonify(ok=True, id=ly.id)

@app.route("/api/add_camera", methods=["POST"])
def add_camera():
    return jsonify(ok=True, id=ENG.add_layer("camera", "Webcam").id)

@app.route("/api/layer/<lid>", methods=["POST"])
def layer_update(lid):
    ENG.update_layer(lid, request.json or {})
    return jsonify(ok=True)

@app.route("/api/layer/<lid>/delete", methods=["POST"])
def layer_delete(lid):
    ENG.remove_layer(lid)
    return jsonify(ok=True)

@app.route("/api/sequence", methods=["POST"])
def sequence():
    d = request.json or {}
    a = ENG.make_sequence(d.get("a", ""), d.get("b", ""))
    return jsonify(ok=a is not None, id=a.id if a else None)

@app.route("/api/layer/<lid>/trigger", methods=["POST"])
def layer_trigger(lid):
    ENG.trigger_layer(lid)
    return jsonify(ok=True)

@app.route("/api/scene/new", methods=["POST"])
def scene_new():
    d = request.json or {}
    sc = ENG.add_scene(d.get("name"), bool(d.get("copy")))
    return jsonify(ok=True, id=sc["id"])

@app.route("/api/scene/<sid>/activate", methods=["POST"])
def scene_activate(sid):
    ENG.activate_scene(sid)
    return jsonify(ok=True)

@app.route("/api/scene/<sid>", methods=["POST"])
def scene_update(sid):
    ENG.update_scene(sid, request.json or {})
    return jsonify(ok=True)

@app.route("/api/scene/<sid>/delete", methods=["POST"])
def scene_delete(sid):
    ENG.remove_scene(sid)
    return jsonify(ok=True)

@app.route("/api/reorder", methods=["POST"])
def reorder():
    ENG.reorder((request.json or {}).get("ids", []))
    return jsonify(ok=True)

@app.route("/api/layer/<lid>/pos")
def layer_pos(lid):
    ly = L(lid)
    p = ly.player if ly else None
    return jsonify(pos=round(p.pos, 3) if p else 0, dur=round(p.dur, 3) if p else 0, hold=bool(p and p.hold))

@app.route("/api/folder", methods=["POST"])
def folder():
    d = request.json or {}
    if d.get("name"):
        ENG.folder_op(str(d["name"]), d)
    return jsonify(ok=True)

@app.route("/api/undo", methods=["POST"])
def undo():
    ok = ENG.undo(bool((request.json or {}).get("redo")))
    return jsonify(ok=ok)

# ---- salvar / abrir cenas em arquivo (.meikam = zip com cenas.json + midias) ----
EXPORT_TMP = os.path.join(tempfile.gettempdir(), "meikam_export.meikam")

@app.route("/api/export")
def export_scenes():
    which = request.args.get("scene", "all")
    if which == "all":
        scenes = list(ENG.scenes)
    else:
        sid = ENG.cur["id"] if which == "cur" else which
        scenes = [sc for sc in ENG.scenes if sc["id"] == sid]
    files, used, out = {}, set(), []
    for sc in scenes:
        lys = []
        for l in sc["layers"]:
            d = layer_to_save(l, ENG.W, ENG.H)
            if l.path and os.path.exists(l.path):
                key = os.path.abspath(l.path)
                if key not in files:
                    base = os.path.basename(l.path); b, e = os.path.splitext(base); nm = base; n = 2
                    while nm.lower() in used:
                        nm = "%s_%d%s" % (b, n, e); n += 1
                    used.add(nm.lower()); files[key] = nm
                d["path"] = "midia/" + files[key]
            elif l.kind != "camera":
                continue
            lys.append(d)
        out.append({"name": sc["name"], "hotkey": sc["hotkey"], "layers": lys})
    data = {"type": "meikam-cenas", "meikam": VERSION, "W": ENG.W, "H": ENG.H, "scenes": out}
    with zipfile.ZipFile(EXPORT_TMP, "w") as z:
        z.writestr("cenas.json", json.dumps(data, ensure_ascii=False, indent=1), compress_type=zipfile.ZIP_DEFLATED)
        for src, nm in files.items():
            z.write(src, "midia/" + nm, compress_type=zipfile.ZIP_STORED)
    name = ("Meikam - todas as cenas" if which == "all" else "Meikam - " + (scenes[0]["name"] if scenes else "cena")) + ".meikam"
    return send_file(EXPORT_TMP, as_attachment=True, download_name=name, mimetype="application/octet-stream", max_age=0)

@app.route("/api/import", methods=["POST"])
def import_scenes():
    f = request.files.get("file")
    if not f:
        return jsonify(ok=False, msg="nenhum arquivo"), 400
    tmp = os.path.join(tempfile.gettempdir(), "meikam_import_%s.zip" % uuid.uuid4().hex[:6])
    f.save(tmp)
    try:
        with zipfile.ZipFile(tmp) as z:
            data = json.loads(z.read("cenas.json").decode("utf-8"))
            if data.get("type") != "meikam-cenas":
                return jsonify(ok=False, msg="esse arquivo nao e de cenas do Meikam")
            dst = os.path.join(MIDIA, "importado", time.strftime("%Y%m%d-%H%M%S"))
            os.makedirs(dst, exist_ok=True)
            for info in z.infolist():
                if info.is_dir() or not info.filename.startswith("midia/"):
                    continue
                nm = os.path.basename(info.filename)           # nunca sai da pasta
                if not nm:
                    continue
                with z.open(info) as src, open(os.path.join(dst, nm), "wb") as out:
                    shutil.copyfileobj(src, out, 1 << 20)
    except zipfile.BadZipFile:
        return jsonify(ok=False, msg="arquivo corrompido ou nao e .meikam")
    except KeyError:
        return jsonify(ok=False, msg="esse arquivo nao e de cenas do Meikam")
    finally:
        try: os.remove(tmp)
        except Exception: pass
    keys = {sc["hotkey"] for sc in ENG.scenes if sc["hotkey"]} | {l.hotkey for sc in ENG.scenes for l in sc["layers"] if l.hotkey}
    names = {sc["name"] for sc in ENG.scenes}
    fresh = len(ENG.scenes) == 1 and not ENG.scenes[0]["layers"]   # PC novo: troca a cena vazia
    if fresh:
        keys, names = set(), set()
    new = []
    for sd in data.get("scenes", []):
        lys = []
        for ld in sd.get("layers", []):
            ld = dict(ld)
            if ld.get("path"):
                ld["path"] = os.path.join(dst, os.path.basename(ld["path"]))
            if ld.get("hotkey") and ld["hotkey"] in keys:
                ld["hotkey"] = ""                              # tecla ja usada aqui: fica sem
            ly = layer_from(ld, new_id=True)
            if ly:
                lys.append(ly)
        nm = sd.get("name") or "Cena"; base = nm; n = 2
        while nm in names:
            nm = "%s (%d)" % (base, n); n += 1
        names.add(nm)
        sc = new_scene(nm, lys)
        hk = sd.get("hotkey", "")
        sc["hotkey"] = "" if hk in keys else hk
        new.append(sc)
    if not new:
        return jsonify(ok=False, msg="o arquivo nao tem cenas")
    old = ENG.scenes[0] if fresh else None
    ENG.scenes.extend(new)
    ENG.activate_scene(new[0]["id"])
    if old is not None:
        ENG.remove_scene(old["id"])
    ENG.rebind_hotkeys(); ENG.save_scene()
    return jsonify(ok=True, n=len(new), id=new[0]["id"])

@app.route("/api/thumb/<lid>")
def thumb(lid):
    ly = L(lid)
    img = None
    if ly and ly.kind == "image" and ly.img is not None:
        a = ly.img[:, :, 3:4].astype(np.float32) / 255
        img = (ly.img[:, :, :3] * a + 30 * (1 - a)).astype(np.uint8)
    elif ly and ly.player is not None:
        for _ in range(30):                    # video ainda abrindo: espera a 1a imagem
            if ly.player.thumb is not None:
                break
            time.sleep(0.05)
        img = ly.player.thumb
    if img is None:
        return Response(status=404)
    h, w = img.shape[:2]
    s = 160 / max(w, h)
    ok, buf = cv2.imencode(".jpg", cv2.resize(img, (max(1, int(w * s)), max(1, int(h * s))), interpolation=cv2.INTER_AREA))
    return Response(buf.tobytes(), mimetype="image/jpeg", headers={"Cache-Control": "max-age=3600"})

@app.route("/api/cameras")
def cameras():
    if ENG.live:
        return jsonify(found=[], busy=True)
    found = []
    for i in range(6):
        c = cv2.VideoCapture(i, cv2.CAP_DSHOW)
        if c.isOpened():
            ok, _ = c.read()
            if ok:
                found.append(i)
        c.release()
    names = dshow_names() or []
    if names:
        ENG.cam_names = names
    return jsonify(found=found, busy=False, names=names)

@app.route("/api/pnp")
def pnp_list():
    cams = pnp_cams()
    if not ENG.pnp_id and cams:
        ENG.pnp_id = cams[0]["InstanceId"]; ENG.save_scene()
    return jsonify(cams=cams, admin=is_admin(), pnp_id=ENG.pnp_id)

def ometv_off():
    ok, msg = (True, "")
    if ENG.pnp_id:
        ok, msg = pnp_set(ENG.pnp_id, True)
    ENG.ometv = False
    if ENG.live:
        time.sleep(1.0)
        threading.Thread(target=ENG._grab_worker, daemon=True).start()
    else:
        ENG.cam_released = False
    return ok, msg

def _ometv_timer():
    # modo automatico: devolve a webcam sozinho quando o tempo acaba
    while True:
        time.sleep(0.5)
        if ENG.ome_t0 and ENG.live:                      # "aparece sozinho X min depois de ligar o OmeTV"
            el = time.time() - ENG.ome_t0
            for ly in list(ENG.layers):
                if ly.ome_min > 0 and ly.id not in ENG.ome_fired and el >= ly.ome_min * 60:
                    ENG.ome_fired.add(ly.id)
                    print("[ometv] %d min: mostrando '%s'" % (ly.ome_min, ly.name))
                    try:
                        if not ly.visible:
                            ENG.trigger_layer(ly.id, True)
                    except Exception as e:
                        print("[aviso]", e)
        u = ENG.ometv_until
        if u and ENG.ometv and time.time() >= u:
            ENG.ometv_until = 0
            print("[ometv] tempo acabou: devolvendo a webcam")
            ometv_off()

@app.route("/api/rec", methods=["POST"])
def rec():
    on = bool((request.json or {}).get("on"))
    if on:
        ok, msg = ENG.rec_start()
        return jsonify(ok=ok, msg=msg)
    ly, msg = ENG.rec_stop()
    return jsonify(ok=ly is not None, msg=msg, id=ly.id if ly else None, name=ly.name if ly else "")

@app.route("/api/ometv", methods=["POST"])
def ometv():
    d = request.json or {}
    if "extend" in d:                                   # "mais tempo"
        if ENG.ometv and ENG.ometv_until:
            ENG.ometv_until = max(ENG.ometv_until, time.time()) + float(d["extend"])
        return jsonify(ok=True)
    on = bool(d.get("on"))
    auto = float(d.get("auto") or 0)
    if not on:
        ENG.ometv_until = 0
        ok, msg = ometv_off()
        return jsonify(ok=ok, msg=("" if ok else "O Windows nao religou a webcam: " + msg))
    if not is_admin():
        return jsonify(ok=False, msg="Abra o Meikam pelo INICIAR.bat e clique SIM no aviso do Windows.")
    if not ENG.pnp_id:
        cams = pnp_cams()
        if not cams:
            return jsonify(ok=False, msg="Nao achei sua webcam real.")
        ENG.pnp_id = cams[0]["InstanceId"]
    if not ENG.live:
        ENG.want_live = True
        ENG.wait(lambda: ENG.live, 8)
    ENG.cam_cmd = "release"
    ENG.wait(lambda: ENG.cam_released, 3)
    time.sleep(0.4)
    ok, msg = pnp_set(ENG.pnp_id, False)
    if not ok:
        threading.Thread(target=ENG._grab_worker, daemon=True).start()
        return jsonify(ok=False, msg="O Windows nao desligou a webcam: " + msg)
    ENG.ometv = True
    if not ENG.ome_t0:                                  # conta a partir da 1a vez (zera so ao fechar o Meikam)
        ENG.ome_t0 = time.time()
    ENG.ometv_until = time.time() + auto if auto > 0 else 0
    return jsonify(ok=True)

# ---- links pro Stream Deck (GET simples) ----
@app.route("/go/<key>")
def go(key):
    k = key.lower()
    if k == "live":
        ENG.want_live = not ENG.want_live
        return "ok"
    if k in ("rec", "gravar"):
        if ENG.rec:
            ENG.rec_stop()
        else:
            ENG.rec_start()
        return "ok"
    for sc in ENG.scenes:
        if sc["id"] == key or sc["name"].lower() == k:
            ENG.activate_scene(sc["id"])
            return "ok"
    for ly in ENG.layers:
        if ly.id == key or ly.name.lower() == k:
            ENG.trigger_layer(ly.id)
            return "ok"
    return Response("camada nao encontrada", status=404)

@app.route("/api/frame")
def frame():
    # devolve o proximo quadro inteiro (o navegador so mostra quando terminou de chegar)
    after = int(request.args.get("after", -1))
    with ENG.jcond:
        if ENG.jpeg_n <= after:
            ENG.jcond.wait(1.0)
        data, n = ENG.jpeg, ENG.jpeg_n
    if not data or n <= after:
        return Response(status=204)
    return Response(data, mimetype="image/jpeg", headers={"X-N": str(n), "Cache-Control": "no-store"})

@app.route("/api/camprops", methods=["POST"])
def camprops():
    cam = ENG.cam
    if cam is None:
        return jsonify(ok=False, msg="Ligue a camera primeiro.")
    def _open():
        try:
            cam.set(cv2.CAP_PROP_SETTINGS, 1)      # janela de ajustes do proprio driver da webcam
        except Exception as e:
            print("[aviso] ajustes da webcam:", e)
    threading.Thread(target=_open, daemon=True).start()
    return jsonify(ok=True)

@app.route("/api/preview.mjpg")
def preview():
    def gen():
        last = -1
        while True:
            with ENG.jcond:
                if ENG.jpeg_n == last:
                    ENG.jcond.wait(1.0)
                data, last = ENG.jpeg, ENG.jpeg_n
            if data:
                yield b"--frame\r\nContent-Type: image/jpeg\r\nContent-Length: " + str(len(data)).encode() + b"\r\n\r\n" + data + b"\r\n"
    return Response(gen(), mimetype="multipart/x-mixed-replace; boundary=frame")

def selftest():
    # usado pelo GitHub pra conferir o Meikam.exe antes de publicar
    ok = True
    def chk(name, cond):
        nonlocal ok
        print(("[ok]  " if cond else "[ERRO] ") + name)
        ok = ok and bool(cond)
    chk("opencv %s" % cv2.__version__, True)
    chk("pyvirtualcam", pyvirtualcam is not None)
    chk("painel web", os.path.exists(os.path.join(RES, "web", "index.html")) and os.path.exists(os.path.join(RES, "web", "meikam-ui.js")))
    chk("modelo de recorte", get_seg() is not None)
    print("  [info] recorte bom (RVM):", get_rvm().name() if get_rvm() else "indisponivel (usa o simples)")
    chk("dlls da camera virtual", all(os.path.exists(os.path.join(RES, "unitycapture", d)) for d in ("UnityCaptureFilter32.dll", "UnityCaptureFilter64.dll")))
    e = Engine(); e.compose(None, 640, 360)
    chk("motor", True)
    print("  [info] som no OmeTV (sounddevice):", "ok" if sd is not None else "indisponivel neste PC")
    nm = dshow_names()
    chk("lista de cameras (%s)" % (", ".join(nm) if nm else "nenhuma"), nm is not None or os.name != "nt")
    print("SELFTEST", "OK" if ok else "FALHOU")
    sys.exit(0 if ok else 1)


# ---------------- atualizacao automatica ----------------
LATEST_URL = "https://artmerico.github.io/Meikod/meikam/latest.json"     # {"v": versao, "t": quando foi publicada (UTC)}
API_REL = "https://api.github.com/repos/Artmerico/Meikod/releases/tags/meikam"
UPD = {"v": "", "state": "", "pct": 0, "dir": ""}      # state: '' | 'baixando' | 'pronto' | 'erro'
UPD_DIR = os.path.join(DATA, "atualizacao")

def ver_t(v):
    try:
        return tuple(int(x) for x in str(v).strip().split(".")[:3])
    except Exception:
        return (0,)

def _upd_ready_dir():
    """atualizacao ja baixada e extraida, mais nova que esta versao? devolve (versao, pasta do Meikam)"""
    best = None
    try:
        for n in os.listdir(UPD_DIR):
            d = os.path.join(UPD_DIR, n, "Meikam")
            if os.path.isfile(os.path.join(d, "Meikam.exe")) and os.path.isfile(os.path.join(UPD_DIR, n, "ok")) \
                    and not os.path.isfile(os.path.join(UPD_DIR, n, "tentou")) and ver_t(n) > ver_t(VERSION):   # ja tentou e nao deu: nao fica em loop
                if best is None or ver_t(n) > ver_t(best[0]):
                    best = (n, d)
    except Exception:
        pass
    return best

def update_worker():
    """procura versao nova no GitHub e baixa em segundo plano (a camera continua funcionando)"""
    if not FROZEN or os.name != "nt":
        return
    import urllib.request
    while True:
        try:
            r = _upd_ready_dir()
            if r:
                UPD.update(v=r[0], state="pronto", pct=100, dir=r[1])
            else:
                with urllib.request.urlopen(LATEST_URL + "?t=%d" % time.time(), timeout=15) as f:
                    lt = json.loads(f.read().decode("utf-8", "replace"))
                nv = str(lt.get("v", ""))[:20]
                zurl = None
                if nv and ver_t(nv) > ver_t(VERSION):
                    # o zip so vale se o GitHub ja terminou de gerar esta versao (asset mais novo que a data da versao)
                    rq = urllib.request.Request(API_REL, headers={"User-Agent": "Meikam", "Accept": "application/vnd.github+json"})
                    with urllib.request.urlopen(rq, timeout=15) as f:
                        rel = json.loads(f.read().decode("utf-8", "replace"))
                    for a in rel.get("assets", []):
                        if a.get("name") == "Meikam.zip" and str(a.get("updated_at", "")) >= str(lt.get("t", "")):
                            zurl = a.get("browser_download_url")
                    if not zurl:
                        time.sleep(600); continue       # ainda gerando: tenta de novo em 10 min
                if zurl:
                    UPD.update(v=nv, state="baixando", pct=0)
                    os.makedirs(UPD_DIR, exist_ok=True)
                    zp = os.path.join(UPD_DIR, "Meikam-%s.zip" % nv)
                    with urllib.request.urlopen(zurl, timeout=60) as f, open(zp + ".part", "wb") as o:
                        tot = int(f.headers.get("Content-Length") or 0); got = 0
                        while True:
                            b = f.read(1 << 18)
                            if not b:
                                break
                            o.write(b); got += len(b)
                            if tot:
                                UPD["pct"] = int(got * 100 / tot)
                    os.replace(zp + ".part", zp)
                    dst = os.path.join(UPD_DIR, nv)
                    shutil.rmtree(dst, ignore_errors=True)
                    with zipfile.ZipFile(zp) as z:
                        z.extractall(dst)
                    os.remove(zp)
                    if not os.path.isfile(os.path.join(dst, "Meikam", "Meikam.exe")):
                        raise RuntimeError("zip sem Meikam.exe")
                    open(os.path.join(dst, "ok"), "w").close()
                    UPD.update(state="pronto", pct=100, dir=os.path.join(dst, "Meikam"))
                    print("[atualizacao] Meikam %s pronto. Clique em 'Atualizar agora' no painel (ou abra o Meikam de novo)." % nv)
        except Exception as e:
            print("[aviso] procurando atualizacao:", str(e)[:100])
            if UPD["state"] == "baixando":
                UPD.update(state="erro")
        time.sleep(3 * 3600)

def apply_update(src, save=True):
    """fecha este Meikam, copia a versao nova por cima e abre de novo (cenas e midias ficam no AppData)"""
    import base64
    app = HERE
    old = [os.path.join(UPD_DIR, n) for n in os.listdir(UPD_DIR) if os.path.join(UPD_DIR, n) != os.path.dirname(src)] if os.path.isdir(UPD_DIR) else []
    q = lambda x: "'" + x.replace("'", "''") + "'"
    ps = ("$ErrorActionPreference='SilentlyContinue';"
          "while(Get-Process -Id %d){Start-Sleep -Milliseconds 400};Start-Sleep -Milliseconds 600;"
          "$ok=$true;try{Copy-Item -Path (Join-Path %s '*') -Destination %s -Recurse -Force -ErrorAction Stop}catch{$ok=$false;$_|Out-File (Join-Path %s 'erro.txt')};"
          "Start-Process -FilePath (Join-Path %s 'Meikam.exe') -WorkingDirectory %s;"
          "if($ok){Remove-Item -Recurse -Force %s}"
          % (os.getpid(), q(src), q(app), q(UPD_DIR), q(app), q(app), q(os.path.dirname(src))))
    for o in old:
        ps += ";Remove-Item -Recurse -Force " + q(o)
    try:
        open(os.path.join(os.path.dirname(src), "tentou"), "w").close()
    except Exception:
        pass
    enc = base64.b64encode(ps.encode("utf-16-le")).decode()
    subprocess.Popen(["powershell", "-NoProfile", "-WindowStyle", "Hidden", "-EncodedCommand", enc],
                     creationflags=0x00000008 | 0x00000200, close_fds=True)   # DETACHED_PROCESS | NEW_PROCESS_GROUP
    print("\n[atualizacao] Instalando Meikam %s... ele abre de novo sozinho." % UPD.get("v"))
    if save:
        try:
            ENG.save_scene()
        except Exception:
            pass
    time.sleep(0.3)
    os._exit(0)

@app.route("/api/update", methods=["POST"])
def api_update():
    if UPD.get("state") != "pronto" or not UPD.get("dir"):
        return jsonify(ok=False, msg="nenhuma atualização pronta")
    threading.Timer(0.5, apply_update, args=(UPD["dir"],)).start()
    return jsonify(ok=True)

def register_protocol():
    """registra o link meikam:// no Windows: o site consegue abrir o Meikam com um botao."""
    if os.name != "nt" or not FROZEN:
        return
    try:
        import winreg
        exe = sys.executable
        k = winreg.CreateKey(winreg.HKEY_CURRENT_USER, r"Software\Classes\meikam")
        winreg.SetValueEx(k, "", 0, winreg.REG_SZ, "URL:Meikam")
        winreg.SetValueEx(k, "URL Protocol", 0, winreg.REG_SZ, "")
        winreg.SetValue(k, "DefaultIcon", winreg.REG_SZ, '"%s",0' % exe)
        winreg.SetValue(k, r"shell\open\command", winreg.REG_SZ, '"%s" "%%1"' % exe)
        winreg.CloseKey(k)
    except Exception as e:
        print("[aviso] nao registrei o botao 'Abrir Meikam' do site:", e)

def main():
    from_site = any(a.lower().startswith("meikam:") for a in sys.argv[1:])   # aberto pelo botao do site
    if "--list-cams" in sys.argv:
        try:
            print("CAMS:" + json.dumps(_dshow_enum()), flush=True)
        except Exception as e:
            print("ERRO:", e, flush=True)
        os._exit(0)
    if "--selftest" in sys.argv:
        selftest()
    local = "http://127.0.0.1:%d" % PORT
    # ja tem um Meikam aberto? (o Windows deixa 2 programas na mesma porta e o antigo continua respondendo)
    try:
        import urllib.request
        with urllib.request.urlopen(local + "/api/state", timeout=1.5) as r:
            other = json.loads(r.read().decode("utf-8", "replace"))
        ver = other.get("version", "antiga")
        print("\n[!] Ja tem um Meikam aberto neste PC (versao %s)." % ver)
        if ver == VERSION:
            print("    Usando o que ja esta aberto.")
            if not from_site:
                webbrowser.open(SITE_URL)
            time.sleep(2)
            return
        print("    Feche a outra janela preta do Meikam (ou finalize python.exe / Meikam.exe")
        print("    no Gerenciador de Tarefas) e abra o Meikam de novo.")
        input("\nEnter para fechar...")
        return
    except SystemExit:
        raise
    except Exception:
        pass
    url = local if ("--local" in sys.argv or os.environ.get("MEIKAM_LOCAL")) else SITE_URL
    try:
        ctypes.windll.kernel32.SetConsoleTitleW("Meikam - nao feche esta janela")
    except Exception:
        pass
    r = _upd_ready_dir() if FROZEN and os.name == "nt" else None
    if r:                                               # atualizacao ja baixada: instala antes de abrir
        UPD.update(v=r[0], state="pronto", dir=r[1])
        apply_update(r[1], save=False)
    print("\n==== Meikam %s ====  designed by Matheus Americo" % VERSION)
    print("Painel: " + url)
    print("Painel offline: " + local)
    print("Deixe esta janela aberta enquanto usa a camera.")
    register_protocol()
    ENG.load_scene()
    if getattr(ENG, "_audio_on", False):
        ENG.audio.set(on=True)
    try:                                                # o Meikam fechou no meio do Modo OmeTV? religa a webcam
        for c in pnp_cams():
            if c.get("Status") == "Error" and c.get("InstanceId") and (c["InstanceId"] == ENG.pnp_id or not ENG.pnp_id):
                ok, msg = pnp_set(c["InstanceId"], True)
                print("[webcam] religuei '%s' que tinha ficado desligada" % c.get("FriendlyName"), "" if ok else msg)
                time.sleep(1.5)
    except Exception as e:
        print("[aviso] conferindo a webcam:", e)
    ENG.rebind_hotkeys()
    threading.Thread(target=_ometv_timer, daemon=True).start()
    threading.Thread(target=update_worker, daemon=True).start()
    threading.Thread(target=ENG.loop, daemon=True).start()
    threading.Thread(target=ENG._preview_loop, daemon=True).start()
    threading.Thread(target=ENG._saver, daemon=True).start()
    if not is_admin():
        print("[aviso] sem administrador: Modo OmeTV e teclas fora do Meikam nao funcionam.")
    def _open():
        try:
            if is_admin():
                subprocess.Popen(["explorer.exe", url])   # abre o navegador como usuario normal
            else:
                webbrowser.open(url)
        except Exception:
            pass
    if not from_site:                                   # veio do site: a pagina ja esta aberta
        threading.Timer(1.0, _open).start()
    import logging
    logging.getLogger("werkzeug").setLevel(logging.ERROR)
    app.run(host="127.0.0.1", port=PORT, threaded=True)

if __name__ == "__main__":
    import faulthandler, traceback
    ERRLOG = os.path.join(DATA, "meikam-erro.log")
    try:                                              # se o Meikam fechar sozinho, o motivo fica salvo aqui
        _flog = open(ERRLOG, "w", encoding="utf-8")
        faulthandler.enable(file=_flog, all_threads=True)
    except Exception:
        pass
    _old_hook = threading.excepthook
    def _thread_err(a):
        print("[erro em segundo plano]", a.exc_type.__name__, a.exc_value)
        try:
            with open(ERRLOG, "a", encoding="utf-8") as f:
                traceback.print_exception(a.exc_type, a.exc_value, a.exc_traceback, file=f)
        except Exception:
            pass
    threading.excepthook = _thread_err
    try:
        main()
    except SystemExit:
        raise
    except BaseException:
        traceback.print_exc()
        try:
            with open(ERRLOG, "a", encoding="utf-8") as f:
                traceback.print_exc(file=f)
        except Exception:
            pass
        print("\n[ERRO] O Meikam parou. Mande pro suporte o arquivo:\n  " + ERRLOG)
        input("\nEnter para fechar...")
