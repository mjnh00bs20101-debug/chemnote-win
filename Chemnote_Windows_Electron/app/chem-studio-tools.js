/* ============================================================================
 * CHEMNOTE STUDIO TOOLS (v15.16)
 * 100% Offline, Modular, Zero-Conflict Creative Chemistry & Study Suite:
 *  1. Cân bằng PTHH tự động (Gauss-Jordan phân số chính xác BigInt) + thả ra giấy
 *  2. Phân tích CTPT (M, độ bất bão hòa k, % nguyên tố) + Quét phân tử đang vẽ
 *  3. Tra cứu Màu kết tủa, Dung dịch, Ngọn lửa, Chỉ thị pH (kèm ô màu thật)
 *  4. Dãy điện hóa & Quy tắc Alpha (ΔE°, chiều tự diễn biến, thả sơ đồ α)
 *  5. Tạo phân tử vector từ Tên / SMILES trực tiếp thành atoms/bonds trên giấy
 *  6. Băng che ôn bài (Study Tape / Active Recall) chạm để hé mở / úp lại
 *  7. Thẻ Ghi chú Ngoại lệ / Mẹo nhớ & Banner Tiêu đề Studygram
 *  8. Tách nền trắng tự động cho ảnh đề bài (#imageFloatingBar)
 *  9. Đồng hồ Pomodoro & Đếm ngược làm đề thi (25' / 50' / 90' / 180')
 * 10. Thước kẻ ảo xoay góc & Kẻ đường thẳng theo mép thước
 * 11. Đánh dấu & Mục lục trang (Bookmarks)
 * 12. Flashcard ôn phản ứng & cơ chế (lật thẻ 2 mặt)
 * ============================================================================ */

(function () {
    'use strict';

    /* ------------------------------------------------------------------------
     * 0. BẢNG NGUYÊN TỬ KHỐI 118 NGUYÊN TỐ & TIỆN ÍCH CHỈ SỐ DƯỚI UNICODE
     * ------------------------------------------------------------------------ */
    const ATOMIC_MASS = {
        H: 1.008, He: 4.003, Li: 6.941, Be: 9.012, B: 10.81, C: 12.011, N: 14.007, O: 15.999, F: 18.998, Ne: 20.18,
        Na: 22.99, Mg: 24.305, Al: 26.982, Si: 28.086, P: 30.974, S: 32.06, Cl: 35.45, Ar: 39.948, K: 39.098, Ca: 40.078,
        Sc: 44.956, Ti: 47.867, V: 50.942, Cr: 51.996, Mn: 54.938, Fe: 55.845, Co: 58.933, Ni: 58.693, Cu: 63.546, Zn: 65.38,
        Ga: 69.723, Ge: 72.63, As: 74.922, Se: 78.971, Br: 79.904, Kr: 83.798, Rb: 85.468, Sr: 87.62, Y: 88.906, Zr: 91.224,
        Nb: 92.906, Mo: 95.95, Tc: 98, Ru: 101.07, Rh: 102.91, Pd: 106.42, Ag: 107.87, Cd: 112.41, In: 114.82, Sn: 118.71,
        Sb: 121.76, Te: 127.6, I: 126.9, Xe: 131.29, Cs: 132.91, Ba: 137.33, La: 138.91, Ce: 140.12, Pt: 195.08, Au: 196.97,
        Hg: 200.59, Pb: 207.2, Bi: 208.98, Ra: 226, U: 238.03
    };
    const SUB_MAP = { '0': '₀', '1': '₁', '2': '₂', '3': '₃', '4': '₄', '5': '₅', '6': '₆', '7': '₇', '8': '₈', '9': '₉' };
    const escHtml = (s) => String(s || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

    function formatChemFormulaUnicode(raw) {
        return String(raw || '').trim().replace(/([A-Za-z\)\]])(\d+)/g, (_, pre, digits) => {
            return pre + digits.split('').map(d => SUB_MAP[d] || d).join('');
        });
    }

    function parseFormulaCounts(formula) {
        const clean = String(formula || '').trim().replace(/\s+/g, '');
        if (!clean) return null;
        // Hỗ trợ ngậm nước kiểu CuSO4.5H2O hoặc CuSO4*5H2O
        const parts = clean.split(/[\.\*·]/);
        const total = {};
        for (const rawPart of parts) {
            if (!rawPart) continue;
            let mul = 1;
            let s = rawPart;
            const mLead = /^(\d+)(.+)$/.exec(s);
            if (mLead) {
                mul = parseInt(mLead[1], 10) || 1;
                s = mLead[2];
            }
            const stack = [{}];
            let i = 0;
            while (i < s.length) {
                const ch = s[i];
                if (ch === '(' || ch === '[') {
                    stack.push({});
                    i++;
                } else if (ch === ')' || ch === ']') {
                    if (stack.length <= 1) return null;
                    i++;
                    let numStr = '';
                    while (i < s.length && /\d/.test(s[i])) { numStr += s[i++]; }
                    const mult = numStr ? parseInt(numStr, 10) : 1;
                    const popped = stack.pop();
                    const top = stack[stack.length - 1];
                    for (const el in popped) {
                        top[el] = (top[el] || 0) + popped[el] * mult;
                    }
                } else if (/[A-Z]/.test(ch)) {
                    let sym = ch;
                    i++;
                    if (i < s.length && /[a-z]/.test(s[i])) sym += s[i++];
                    let numStr = '';
                    while (i < s.length && /\d/.test(s[i])) { numStr += s[i++]; }
                    const cnt = numStr ? parseInt(numStr, 10) : 1;
                    const top = stack[stack.length - 1];
                    top[sym] = (top[sym] || 0) + cnt;
                } else {
                    return null;
                }
            }
            if (stack.length !== 1) return null;
            const cur = stack[0];
            for (const el in cur) {
                total[el] = (total[el] || 0) + cur[el] * mul;
            }
        }
        return Object.keys(total).length ? total : null;
    }

    /* ------------------------------------------------------------------------
     * 1. MÁY CÂN BẰNG PHƯƠNG TRÌNH HÓA HỌC (GAUSS-JORDAN BIGINT CHÍNH XÁC 100%)
     * ------------------------------------------------------------------------ */
    function bgcd(a, b) {
        a = a < 0n ? -a : a;
        b = b < 0n ? -b : b;
        while (b !== 0n) { const t = a % b; a = b; b = t; }
        return a || 1n;
    }
    function blcm(a, b) {
        if (a === 0n || b === 0n) return 0n;
        return (a < 0n ? -a : a) / bgcd(a, b) * (b < 0n ? -b : b);
    }
    function frac(n, d = 1n) {
        if (d < 0n) { n = -n; d = -d; }
        const g = bgcd(n, d);
        return { n: n / g, d: d / g };
    }
    const fAdd = (a, b) => frac(a.n * b.d + b.n * a.d, a.d * b.d);
    const fSub = (a, b) => frac(a.n * b.d - b.n * a.d, a.d * b.d);
    const fMul = (a, b) => frac(a.n * b.n, a.d * b.d);
    const fDiv = (a, b) => frac(a.n * b.d, a.d * b.n);

    function balanceChemEquation(input) {
        const raw = String(input || '').trim();
        if (!raw) return { error: 'Vui lòng nhập phương trình hóa học.' };
        const sides = raw.split(/->|=>|=|→|⇌/);
        if (sides.length !== 2) return { error: 'Cần có đúng 1 dấu mũi tên (-> hoặc =) ngăn cách 2 vế.' };
        const leftRaw = sides[0].split('+').map(s => s.trim().replace(/^\d+\s*/, '')).filter(Boolean);
        const rightRaw = sides[1].split('+').map(s => s.trim().replace(/^\d+\s*/, '')).filter(Boolean);
        if (!leftRaw.length || !rightRaw.length) return { error: 'Thiếu chất tham gia hoặc sản phẩm.' };

        const allSpecies = [...leftRaw, ...rightRaw];
        const parsed = [];
        const elSet = new Set();
        for (const sp of allSpecies) {
            const cnt = parseFormulaCounts(sp);
            if (!cnt) return { error: `Không đọc được công thức "${sp}". Hãy kiểm tra chữ hoa/thường (VD: Fe2O3, H2SO4).` };
            parsed.push(cnt);
            Object.keys(cnt).forEach(e => elSet.add(e));
        }

        const elements = Array.from(elSet);
        const rows = elements.length;
        const cols = allSpecies.length;
        const M = [];
        for (let r = 0; r < rows; r++) {
            const el = elements[r];
            const row = [];
            for (let c = 0; c < cols; c++) {
                const v = BigInt(parsed[c][el] || 0);
                row.push(frac(c < leftRaw.length ? v : -v, 1n));
            }
            M.push(row);
        }

        // Gauss-Jordan RREF
        const pivotCols = [];
        let lead = 0;
        for (let r = 0; r < rows && lead < cols; r++) {
            let i = r;
            while (i < rows && M[i][lead].n === 0n) i++;
            if (i === rows) {
                lead++;
                r--;
                continue;
            }
            if (i !== r) { const tmp = M[r]; M[r] = M[i]; M[i] = tmp; }
            const lv = M[r][lead];
            for (let j = 0; j < cols; j++) M[r][j] = fDiv(M[r][j], lv);
            for (let k = 0; k < rows; k++) {
                if (k !== r && M[k][lead].n !== 0n) {
                    const f = M[k][lead];
                    for (let j = 0; j < cols; j++) M[k][j] = fSub(M[k][j], fMul(f, M[r][j]));
                }
            }
            pivotCols.push(lead);
            lead++;
        }

        const freeCols = [];
        for (let c = 0; c < cols; c++) {
            if (!pivotCols.includes(c)) freeCols.push(c);
        }
        if (freeCols.length === 0) return { error: 'Phương trình không có nghiệm cân bằng hợp lệ (kiểm tra lại nguyên tố 2 vế).' };

        // Gán 1 cho các biến tự do (thông thường có 1 biến tự do)
        const sol = new Array(cols).fill(null).map(() => frac(0n, 1n));
        freeCols.forEach(fc => { sol[fc] = frac(1n, 1n); });
        for (let r = 0; r < pivotCols.length; r++) {
            const pc = pivotCols[r];
            let sum = frac(0n, 1n);
            for (const fc of freeCols) {
                sum = fSub(sum, fMul(M[r][fc], sol[fc]));
            }
            sol[pc] = sum;
        }

        let commonDen = 1n;
        for (const s of sol) commonDen = blcm(commonDen, s.d);
        let ints = sol.map(s => (s.n * (commonDen / s.d)));
        if (ints.every(v => v <= 0n)) ints = ints.map(v => -v);
        if (ints.some(v => v <= 0n)) return { error: 'Không tìm được bộ hệ số nguyên dương — hãy kiểm tra xem 2 vế đã đủ chất chưa.' };

        let g = ints[0];
        for (let i = 1; i < ints.length; i++) g = bgcd(g, ints[i]);
        ints = ints.map(v => Number(v / g));

        const fmtSide = (arr, offset) => arr.map((sp, idx) => {
            const coef = ints[offset + idx];
            return (coef > 1 ? String(coef) : '') + formatChemFormulaUnicode(sp);
        }).join(' + ');

        const leftStr = fmtSide(leftRaw, 0);
        const rightStr = fmtSide(rightRaw, leftRaw.length);
        return {
            ok: true,
            leftStr,
            rightStr,
            equation: `${leftStr} → ${rightStr}`,
            coeffs: ints
        };
    }

    function renderTextCardDataUrl(titleText, bodyLines, accentHex = '#0284c7', bgRgba = 'rgba(255,255,255,0.92)') {
        const dpr = 2;
        const padX = 22, padY = 16;
        const tmp = document.createElement('canvas').getContext('2d');
        tmp.font = '700 22px "Inter", -apple-system, sans-serif';
        let maxW = titleText ? tmp.measureText(titleText).width : 0;
        tmp.font = '600 18px "Inter", -apple-system, sans-serif';
        const lines = Array.isArray(bodyLines) ? bodyLines : [String(bodyLines || '')];
        lines.forEach(ln => { maxW = Math.max(maxW, tmp.measureText(ln).width); });

        const w = Math.max(240, Math.min(720, Math.ceil(maxW) + padX * 2 + 12));
        const titleH = titleText ? 30 : 0;
        const lineH = 26;
        const h = padY * 2 + titleH + lines.length * lineH + (titleText && lines.length ? 6 : 0);

        const cvs = document.createElement('canvas');
        cvs.width = w * dpr;
        cvs.height = h * dpr;
        const g = cvs.getContext('2d');
        g.scale(dpr, dpr);

        g.fillStyle = bgRgba;
        g.beginPath();
        g.roundRect(2, 2, w - 4, h - 4, 12);
        g.fill();
        g.strokeStyle = accentHex;
        g.lineWidth = 2;
        g.stroke();

        let y = padY;
        if (titleText) {
            g.fillStyle = accentHex;
            g.font = '800 16px "Inter", -apple-system, sans-serif';
            g.textBaseline = 'top';
            g.fillText(titleText, padX, y);
            y += titleH;
        }
        g.fillStyle = '#0f172a';
        g.font = '700 19px "Inter", -apple-system, sans-serif';
        g.textBaseline = 'top';
        lines.forEach(ln => {
            g.fillText(ln, padX, y);
            y += lineH;
        });
        return { dataUrl: cvs.toDataURL('image/png'), natW: w, natH: h };
    }

    function dropBalancedEquationToPaper(eqText) {
        const { dataUrl, natW, natH } = renderTextCardDataUrl('', [eqText], '#0284c7', 'rgba(240, 249, 255, 0.92)');
        if (typeof insertDataUrlImageToPage === 'function') {
            insertDataUrlImageToPage(dataUrl, natW, natH, { maxW: Math.min(580, A4_WIDTH * 0.85) });
            closeChemAssistantModal();
            if (typeof showGestureToast === 'function') showGestureToast('⚖️ Đã thả phương trình cân bằng lên giấy A4!');
        }
    }

    /* ------------------------------------------------------------------------
     * 2. PHÂN TÍCH CTPT (M, k, %) & QUÉT PHÂN TỬ ĐANG VẼ TRÊN GIẤY
     * ------------------------------------------------------------------------ */
    function analyzeChemFormula(raw) {
        const cnt = parseFormulaCounts(raw);
        if (!cnt) return { error: 'Công thức không hợp lệ (VD: C8H8O2, C6H5NO2, Fe2(SO4)3).' };
        let mass = 0;
        const rows = [];
        for (const el of Object.keys(cnt)) {
            const am = ATOMIC_MASS[el];
            if (!am) return { error: `Không tìm thấy nguyên tố "${el}".` };
            const sub = am * cnt[el];
            mass += sub;
            rows.push({ el, n: cnt[el], sub });
        }
        rows.forEach(r => { r.pct = (r.sub / mass) * 100; });

        const C = cnt.C || 0, H = cnt.H || 0, N = cnt.N || 0;
        const X = (cnt.F || 0) + (cnt.Cl || 0) + (cnt.Br || 0) + (cnt.I || 0);
        let kVal = null, kHint = '';
        if (C > 0) {
            kVal = (2 * C + 2 + N - H - X) / 2;
            if (kVal === 0) kHint = 'Mạch hở no (ankan / ancol no / ete / amin no...)';
            else if (kVal === 1) kHint = '1 liên kết π (C=C, C=O) hoặc 1 vòng no';
            else if (kVal === 2) kHint = '1 nối ba C≡C, 2 nối đôi, hoặc 1 vòng + 1 π';
            else if (kVal >= 4 && C >= 6) kHint = `Có khả năng chứa vòng benzen (k ≥ 4)${kVal > 4 ? ` + ${kVal - 4} nhóm π/vòng thêm` : ''}`;
            else if (kVal > 0) kHint = `Tổng số vòng + liên kết π = ${kVal}`;
            else kHint = 'Kiểm tra lại hóa trị / có thể là ion hoặc gốc tự do';
        }
        return { ok: true, pretty: formatChemFormulaUnicode(raw), mass, rows, kVal, kHint };
    }

    function scanActivePageMolecules() {
        const doc = typeof getDocState === 'function' ? getDocState() : null;
        if (!doc || !Array.isArray(doc.atoms) || !doc.atoms.length) return [];
        const adj = new Map();
        doc.atoms.forEach(a => adj.set(a.id, []));
        (doc.bonds || []).forEach(b => {
            const ord = b.order || 1;
            if (adj.has(b.a1)) adj.get(b.a1).push({ to: b.a2, ord });
            if (adj.has(b.a2)) adj.get(b.a2).push({ to: b.a1, ord });
        });
        const atomById = new Map(doc.atoms.map(a => [a.id, a]));
        const valMap = { C: 4, N: 3, O: 2, S: 2, P: 3, F: 1, Cl: 1, Br: 1, I: 1, Si: 4, B: 3 };
        const seen = new Set();
        const comps = [];
        for (const a of doc.atoms) {
            if (seen.has(a.id)) continue;
            const q = [a.id];
            seen.add(a.id);
            const list = [];
            while (q.length) {
                const id = q.shift();
                list.push(atomById.get(id));
                (adj.get(id) || []).forEach(e => {
                    if (!seen.has(e.to)) { seen.add(e.to); q.push(e.to); }
                });
            }
            const counts = {};
            for (const at of list) {
                const rawLbl = String(at.label || 'C').trim();
                const parsedLbl = parseFormulaCounts(rawLbl);
                const bondSum = (adj.get(at.id) || []).reduce((s, e) => s + e.ord, 0);
                if (parsedLbl && Object.keys(parsedLbl).length > 1) {
                    for (const k in parsedLbl) counts[k] = (counts[k] || 0) + parsedLbl[k];
                } else {
                    const sym = parsedLbl ? Object.keys(parsedLbl)[0] : 'C';
                    counts[sym] = (counts[sym] || 0) + 1;
                    const v = valMap[sym];
                    if (v && bondSum < v) {
                        counts.H = (counts.H || 0) + (v - bondSum);
                    }
                }
            }
            // Hill order: C, H, then alphabetical
            const keys = Object.keys(counts).sort((x, y) => {
                if (x === 'C') return -1; if (y === 'C') return 1;
                if (x === 'H') return -1; if (y === 'H') return 1;
                return x.localeCompare(y);
            });
            const fStr = keys.map(k => k + (counts[k] > 1 ? counts[k] : '')).join('');
            const res = analyzeChemFormula(fStr);
            if (res.ok) comps.push({ atomCount: list.length, formula: fStr, ...res });
        }
        return comps;
    }

    /* ------------------------------------------------------------------------
     * 3. KHO MÀU SẮC KẾT TỦA, DUNG DỊCH, NGỌN LỬA & CHỈ THỊ pH
     * ------------------------------------------------------------------------ */
    const CHEM_COLORS_DB = [
        { cat: 'kt', name: 'Fe(OH)₃', desc: 'Kết tủa nâu đỏ', hex: '#9a3412' },
        { cat: 'kt', name: 'Fe(OH)₂', desc: 'Trắng xanh (hóa nâu ngoài KK)', hex: '#bbf7d0' },
        { cat: 'kt', name: 'Cu(OH)₂', desc: 'Kết tủa xanh lam', hex: '#2563eb' },
        { cat: 'kt', name: 'AgCl', desc: 'Kết tủa trắng (đen dần ngoài AS)', hex: '#f8fafc' },
        { cat: 'kt', name: 'AgBr', desc: 'Kết tủa vàng nhạt', hex: '#fef08a' },
        { cat: 'kt', name: 'AgI', desc: 'Kết tủa vàng đậm', hex: '#eab308' },
        { cat: 'kt', name: 'Ag₃PO₄', desc: 'Kết tủa vàng tươi', hex: '#facc15' },
        { cat: 'kt', name: 'BaSO₄ / CaCO₃', desc: 'Kết tủa trắng bền', hex: '#ffffff' },
        { cat: 'kt', name: 'CuS / PbS / Ag₂S', desc: 'Kết tủa đen (không tan axit)', hex: '#0f172a' },
        { cat: 'kt', name: 'CdS', desc: 'Kết tủa vàng tươi', hex: '#fbbf24' },
        { cat: 'kt', name: 'MnS', desc: 'Kết tủa hồng nhạt', hex: '#f9a8d4' },
        { cat: 'kt', name: 'Cr(OH)₃', desc: 'Kết tủa lục xám (lưỡng tính)', hex: '#4d7c0f' },
        { cat: 'kt', name: 'Cu₂O', desc: 'Kết tủa đỏ gạch (pư glucozơ)', hex: '#c2410c' },
        { cat: 'kt', name: '2,4,6-Tribromphenol', desc: 'Kết tủa trắng', hex: '#f1f5f9' },
        { cat: 'dd', name: 'Cu²⁺ (dd)', desc: 'Dung dịch xanh lam', hex: '#0284c7' },
        { cat: 'dd', name: 'Fe²⁺ (dd)', desc: 'Dung dịch xanh lục nhạt', hex: '#86efac' },
        { cat: 'dd', name: 'Fe³⁺ (dd)', desc: 'Dung dịch vàng nâu', hex: '#d97706' },
        { cat: 'dd', name: 'MnO₄⁻ (KMnO₄)', desc: 'Dung dịch tím đậm', hex: '#7e22ce' },
        { cat: 'dd', name: 'Cr₂O₇²⁻ (axit)', desc: 'Dung dịch màu da cam', hex: '#f97316' },
        { cat: 'dd', name: 'CrO₄²⁻ (kiềm)', desc: 'Dung dịch màu vàng chanh', hex: '#facc15' },
        { cat: 'dd', name: '[Fe(SCN)]²⁺', desc: 'Phức màu đỏ máu (nhận Fe³⁺)', hex: '#991b1b' },
        { cat: 'dd', name: '[Cu(NH₃)₄]²⁺', desc: 'Phức xanh thẫm', hex: '#1d4ed8' },
        { cat: 'dd', name: 'I₂ + Hồ tinh bột', desc: 'Phức xanh tím đặc trưng', hex: '#312e81' },
        { cat: 'dd', name: 'Cu(OH)₂ + Poliancol', desc: 'Phức xanh lam thẫm', hex: '#1e40af' },
        { cat: 'dd', name: 'Biuret (Peptit)', desc: 'Phức màu tím đặc trưng', hex: '#9333ea' },
        { cat: 'fl', name: 'Na⁺ (Ngọn lửa)', desc: 'Màu vàng tươi đặc trưng', hex: '#facc15' },
        { cat: 'fl', name: 'K⁺ (Ngọn lửa)', desc: 'Màu tím nhạt (hoa cà)', hex: '#c084fc' },
        { cat: 'fl', name: 'Li⁺ / Sr²⁺', desc: 'Màu đỏ son rực', hex: '#e11d48' },
        { cat: 'fl', name: 'Ca²⁺ (Ngọn lửa)', desc: 'Màu đỏ cam (đỏ gạch)', hex: '#ea580c' },
        { cat: 'fl', name: 'Ba²⁺ (Ngọn lửa)', desc: 'Màu lục vàng', hex: '#84cc16' },
        { cat: 'fl', name: 'Cu²⁺ (Ngọn lửa)', desc: 'Màu xanh lục lam', hex: '#10b981' },
        { cat: 'ph', name: 'Quỳ tím', desc: 'Axit: Đỏ | Trung: Tím | Kiềm: Xanh', hex: '#6366f1' },
        { cat: 'ph', name: 'Phenolphtalein', desc: 'pH < 8.2: Không màu | Kiềm: Hồng', hex: '#ec4899' },
        { cat: 'ph', name: 'Metyl da cam', desc: 'Axit: Đỏ | pH > 4.4: Vàng', hex: '#f59e0b' }
    ];

    /* ------------------------------------------------------------------------
     * 4. DÃY ĐIỆN HÓA KIM LOẠI & QUY TẮC ALPHA (α)
     * ------------------------------------------------------------------------ */
    const ELECTROCHEM_SERIES = [
        { ox: 'K⁺', red: 'K', e0: -2.93 },
        { ox: 'Ba²⁺', red: 'Ba', e0: -2.91 },
        { ox: 'Ca²⁺', red: 'Ca', e0: -2.87 },
        { ox: 'Na⁺', red: 'Na', e0: -2.71 },
        { ox: 'Mg²⁺', red: 'Mg', e0: -2.37 },
        { ox: 'Al³⁺', red: 'Al', e0: -1.66 },
        { ox: 'Mn²⁺', red: 'Mn', e0: -1.18 },
        { ox: 'Zn²⁺', red: 'Zn', e0: -0.76 },
        { ox: 'Cr³⁺', red: 'Cr', e0: -0.74 },
        { ox: 'Fe²⁺', red: 'Fe', e0: -0.44 },
        { ox: 'Ni²⁺', red: 'Ni', e0: -0.26 },
        { ox: 'Sn²⁺', red: 'Sn', e0: -0.14 },
        { ox: 'Pb²⁺', red: 'Pb', e0: -0.13 },
        { ox: '2H⁺', red: 'H₂', e0: 0.00 },
        { ox: 'Cu²⁺', red: 'Cu', e0: +0.34 },
        { ox: 'I₂', red: '2I⁻', e0: +0.54 },
        { ox: 'Fe³⁺', red: 'Fe²⁺', e0: +0.77 },
        { ox: 'Ag⁺', red: 'Ag', e0: +0.80 },
        { ox: 'Hg²⁺', red: 'Hg', e0: +0.85 },
        { ox: 'Br₂', red: '2Br⁻', e0: +1.07 },
        { ox: 'Cl₂', red: '2Cl⁻', e0: +1.36 },
        { ox: 'Au³⁺', red: 'Au', e0: +1.50 }
    ];

    /* ------------------------------------------------------------------------
     * 5. TẠO PHÂN TỬ VECTOR TỪ TÊN / SMILES THẲNG LÊN GIẤY A4 (ATOMS + BONDS)
     * ------------------------------------------------------------------------ */
    const PRESET_MOLECULES = {
        benzene: { name: 'Benzen (C₆H₆)', smiles: 'c1ccccc1' },
        toluene: { name: 'Toluen (C₇H₈)', smiles: 'Cc1ccccc1' },
        phenol: { name: 'Phenol (C₆H₅OH)', smiles: 'Oc1ccccc1' },
        aniline: { name: 'Anilin (C₆H₅NH₂)', smiles: 'Nc1ccccc1' },
        benzoic: { name: 'Axit benzoic', smiles: 'OC(=O)c1ccccc1' },
        nitrobenzene: { name: 'Nitrobenzen', smiles: 'O2Nc1ccccc1' },
        styrene: { name: 'Stiren', smiles: 'C=Cc1ccccc1' },
        ethanol: { name: 'Etanol (C₂H₅OH)', smiles: 'CCO' },
        acetic: { name: 'Axit axetic (CH₃COOH)', smiles: 'CC(=O)O' },
        acetone: { name: 'Axeton (CH₃COCH₃)', smiles: 'CC(=O)C' },
        isoprene: { name: 'Isopren', smiles: 'C=CC(C)=C' },
        butadiene: { name: 'Buta-1,3-đien', smiles: 'C=CC=C' },
        glycine: { name: 'Glyxin', smiles: 'NCC(=O)O' },
        alanine: { name: 'Alanin', smiles: 'CC(N)C(=O)O' },
        glycerol: { name: 'Glixerol', smiles: 'OCC(O)CO' },
        urea: { name: 'Ure', smiles: 'NC(=O)N' },
        acetylene: { name: 'Axetilen', smiles: 'C#C' },
        ethyl_acetate: { name: 'Etyl axetat', smiles: 'CC(=O)OCC' }
    };

    function insertMoleculeFromSmilesOrName(rawQuery) {
        const doc = typeof getDocState === 'function' ? getDocState() : null;
        if (!doc) return false;
        let q = String(rawQuery || '').trim();
        if (!q) return false;
        const low = q.toLowerCase().replace(/[\s\-]+/g, '_');
        let smiles = q;
        for (const k in PRESET_MOLECULES) {
            if (low === k || PRESET_MOLECULES[k].name.toLowerCase().includes(q.toLowerCase())) {
                smiles = PRESET_MOLECULES[k].smiles;
                break;
            }
        }

        const L = (typeof BOND_LENGTH === 'number' && BOND_LENGTH > 0) ? BOND_LENGTH : 44;
        const cx = Math.round(A4_WIDTH * 0.5);
        const cy = Math.max(120, Math.min(A4_HEIGHT - 160, Math.round((-panY / zoom - getPageYOffset(getActiveNotebook().activePageIndex || 0)) + 220)));
        if (typeof saveHistorySnapshot === 'function') saveHistorySnapshot();
        const col = (typeof penColor === 'string' && penColor) ? penColor : '#0f172a';
        const newAtoms = [];
        const newBonds = [];
        const mkA = (x, y, label = 'C') => {
            const a = { id: genId('a'), x, y, label, color: col };
            newAtoms.push(a);
            return a;
        };
        const mkB = (a1, a2, order = 1) => {
            newBonds.push({ id: genId('b'), a1: a1.id, a2: a2.id, order, stereo: null, color: col });
        };

        // Xử lý nhanh vòng thơm c1ccccc1 kèm nhóm thế phía trước
        const benzMatch = /^(.*)c1ccccc1(.*)$/.exec(smiles);
        if (benzMatch) {
            const pre = benzMatch[1];
            const ringVerts = [];
            for (let i = 0; i < 6; i++) {
                const ang = -Math.PI / 2 + i * (Math.PI / 3);
                ringVerts.push(mkA(cx + L * Math.cos(ang), cy + L * Math.sin(ang), 'C'));
            }
            for (let i = 0; i < 6; i++) {
                mkB(ringVerts[i], ringVerts[(i + 1) % 6], i % 2 === 0 ? 2 : 1);
            }
            if (pre) {
                const topV = ringVerts[0];
                if (pre === 'O') {
                    const o = mkA(topV.x, topV.y - L, 'OH');
                    mkB(topV, o, 1);
                } else if (pre === 'N') {
                    const n = mkA(topV.x, topV.y - L, 'NH2');
                    mkB(topV, n, 1);
                } else if (pre === 'C') {
                    const c = mkA(topV.x, topV.y - L, 'CH3');
                    mkB(topV, c, 1);
                } else if (pre === 'O2N') {
                    const n = mkA(topV.x, topV.y - L, 'NO2');
                    mkB(topV, n, 1);
                } else if (pre === 'C=C') {
                    const c1 = mkA(topV.x + L * 0.866, topV.y - L * 0.5, 'C');
                    const c2 = mkA(c1.x + L * 0.866, c1.y + L * 0.5, 'C');
                    mkB(topV, c1, 1); mkB(c1, c2, 2);
                } else if (pre === 'OC(=O)') {
                    const c1 = mkA(topV.x, topV.y - L, 'C');
                    const o1 = mkA(c1.x - L * 0.866, c1.y - L * 0.5, 'O');
                    const o2 = mkA(c1.x + L * 0.866, c1.y - L * 0.5, 'OH');
                    mkB(topV, c1, 1); mkB(c1, o1, 2); mkB(c1, o2, 1);
                }
            }
        } else {
            // Parser SMILES mạch thẳng & phân nhánh (hỗ trợ =, #, (), C, N, O, S, F, Cl, Br, I)
            const tokens = [];
            let i = 0;
            while (i < smiles.length) {
                const ch = smiles[i];
                if (ch === '(' || ch === ')' || ch === '=' || ch === '#') {
                    tokens.push(ch); i++;
                } else if (/[A-Z]/.test(ch)) {
                    let sym = ch; i++;
                    if (i < smiles.length && /[a-z]/.test(smiles[i])) sym += smiles[i++];
                    tokens.push(sym);
                } else {
                    i++;
                }
            }
            if (!tokens.length) return false;
            const branchStack = [];
            let prevAtom = null;
            let pendingOrder = 1;
            let stepIdx = 0;
            let curX = cx - L * 1.5, curY = cy;
            for (const tk of tokens) {
                if (tk === '=') { pendingOrder = 2; continue; }
                if (tk === '#') { pendingOrder = 3; continue; }
                if (tk === '(') {
                    branchStack.push({ atom: prevAtom, x: curX, y: curY, step: stepIdx });
                    continue;
                }
                if (tk === ')') {
                    const st = branchStack.pop();
                    if (st) { prevAtom = st.atom; curX = st.x; curY = st.y; stepIdx = st.step; }
                    continue;
                }
                let nx = curX, ny = curY;
                if (prevAtom) {
                    const inBranch = branchStack.length > 0 && branchStack[branchStack.length - 1].atom === prevAtom;
                    if (inBranch) {
                        const dirY = (stepIdx % 2 === 0) ? -1 : 1;
                        nx = prevAtom.x;
                        ny = prevAtom.y + dirY * L;
                    } else {
                        const ang = (stepIdx % 2 === 0) ? -Math.PI / 6 : Math.PI / 6;
                        nx = prevAtom.x + L * Math.cos(ang);
                        ny = prevAtom.y + L * Math.sin(ang);
                        stepIdx++;
                    }
                }
                const a = mkA(nx, ny, tk);
                if (prevAtom) mkB(prevAtom, a, pendingOrder);
                prevAtom = a; curX = nx; curY = ny; pendingOrder = 1;
            }
        }

        if (!newAtoms.length) return false;
        doc.atoms = (doc.atoms || []).concat(newAtoms);
        doc.bonds = (doc.bonds || []).concat(newBonds);
        if (typeof enforceAllValenceAndHydrogens === 'function') enforceAllValenceAndHydrogens(doc);
        if (typeof invalidateInkBaseLayerCache === 'function') invalidateInkBaseLayerCache();
        if (typeof persistLibrary === 'function') persistLibrary();
        if (typeof renderAll === 'function') renderAll();
        return true;
    }

    /* ------------------------------------------------------------------------
     * 6. BĂNG CHE ÔN BÀI (STUDY TAPE / ACTIVE RECALL)
     * ------------------------------------------------------------------------ */
    function addStudyTapeToPage(colorHex = '#38bdf8', labelText = '') {
        const doc = typeof getDocState === 'function' ? getDocState() : null;
        if (!doc) return;
        if (!Array.isArray(doc.studyTapes)) doc.studyTapes = [];
        if (typeof saveHistorySnapshot === 'function') saveHistorySnapshot();
        const w = 180, h = 42;
        const x = Math.round((A4_WIDTH - w) / 2);
        const y = Math.max(60, Math.min(A4_HEIGHT - h - 60, Math.round((-panY / zoom - getPageYOffset(getActiveNotebook().activePageIndex || 0)) + 160)));
        doc.studyTapes.push({
            id: genId('tape'),
            x, y, w, h,
            color: colorHex || '#38bdf8',
            revealed: false,
            label: labelText || '👁 Chạm để hé mở'
        });
        if (typeof invalidateInkBaseLayerCache === 'function') invalidateInkBaseLayerCache();
        if (typeof persistLibrary === 'function') persistLibrary();
        if (typeof renderAll === 'function') renderAll();
        if (typeof showGestureToast === 'function') showGestureToast('🃏 Đã dán Băng che ôn bài — chạm vào dải băng để hé mở / che lại!');
    }

    function toggleAllStudyTapes(revealState) {
        const doc = typeof getDocState === 'function' ? getDocState() : null;
        if (!doc || !Array.isArray(doc.studyTapes) || !doc.studyTapes.length) {
            if (typeof showGestureToast === 'function') showGestureToast('Trang hiện tại chưa có Băng che ôn bài nào.');
            return;
        }
        doc.studyTapes.forEach(t => { t.revealed = !!revealState; });
        if (typeof invalidateInkBaseLayerCache === 'function') invalidateInkBaseLayerCache();
        if (typeof persistLibrary === 'function') persistLibrary();
        if (typeof renderAll === 'function') renderAll();
    }

    function clearPageStudyTapes() {
        const doc = typeof getDocState === 'function' ? getDocState() : null;
        if (!doc || !Array.isArray(doc.studyTapes) || !doc.studyTapes.length) return;
        if (typeof saveHistorySnapshot === 'function') saveHistorySnapshot();
        doc.studyTapes = [];
        if (typeof invalidateInkBaseLayerCache === 'function') invalidateInkBaseLayerCache();
        if (typeof persistLibrary === 'function') persistLibrary();
        if (typeof renderAll === 'function') renderAll();
        if (typeof showGestureToast === 'function') showGestureToast('🗑 Đã xóa toàn bộ Băng che ôn bài trên trang này.');
    }

    function renderStudyTapesOnContext(c, doc) {
        const tapes = doc?.studyTapes;
        if (!Array.isArray(tapes) || !tapes.length) return;
        c.save();
        for (const tp of tapes) {
            const x = tp.x, y = tp.y, w = tp.w, h = tp.h;
            const col = tp.color || '#38bdf8';
            c.save();
            c.beginPath();
            c.roundRect(x, y, w, h, 8);
            if (tp.revealed) {
                c.fillStyle = 'rgba(148, 163, 184, 0.10)';
                c.fill();
                c.setLineDash([5, 4]);
                c.strokeStyle = col;
                c.lineWidth = 1.6;
                c.stroke();
            } else {
                c.fillStyle = col;
                c.globalAlpha = 0.94;
                c.fill();
                c.globalAlpha = 1;
                c.strokeStyle = 'rgba(15, 23, 42, 0.25)';
                c.lineWidth = 1.4;
                c.stroke();
                c.fillStyle = '#0f172a';
                c.font = '800 12px "Inter", -apple-system, sans-serif';
                c.textAlign = 'center';
                c.textBaseline = 'middle';
                c.fillText(tp.label || '👁 Chạm để hé mở', x + w / 2, y + h / 2);
            }
            c.restore();
        }
        c.restore();
    }

    // Bắt chạm nhanh vào Băng che ôn bài (không cản trở vẽ nét/vuốt trang)
    let _tapeTapDown = null;
    if (typeof window !== 'undefined') {
        window.addEventListener('pointerdown', (e) => {
            if (!e || e.target?.id !== 'chemCanvas') { _tapeTapDown = null; return; }
            const doc = typeof getDocState === 'function' ? getDocState() : null;
            if (!doc || !Array.isArray(doc.studyTapes) || !doc.studyTapes.length) { _tapeTapDown = null; return; }
            if (typeof screenToWorld !== 'function') return;
            const pt = screenToWorld(e.clientX, e.clientY);
            const hit = doc.studyTapes.find(tp => pt.x >= tp.x && pt.x <= tp.x + tp.w && pt.y >= tp.y && pt.y <= tp.y + tp.h);
            _tapeTapDown = hit ? { id: hit.id, x: e.clientX, y: e.clientY, t: performance.now() } : null;
        }, true);
        window.addEventListener('pointerup', (e) => {
            if (!_tapeTapDown || !e) return;
            const dt = performance.now() - _tapeTapDown.t;
            const dist = Math.hypot(e.clientX - _tapeTapDown.x, e.clientY - _tapeTapDown.y);
            const targetId = _tapeTapDown.id;
            _tapeTapDown = null;
            if (dt < 320 && dist < 10) {
                const doc = typeof getDocState === 'function' ? getDocState() : null;
                const hit = doc?.studyTapes?.find(tp => tp.id === targetId);
                if (hit) {
                    hit.revealed = !hit.revealed;
                    if (typeof invalidateInkBaseLayerCache === 'function') invalidateInkBaseLayerCache();
                    if (typeof persistLibrary === 'function') persistLibrary();
                    if (typeof renderAll === 'function') renderAll();
                }
            }
        }, true);
    }

    /* ------------------------------------------------------------------------
     * 7. THẺ GHI CHÚ NGOẠI LỆ / MẸO NHỚ & BANNER TIÊU ĐỀ STUDYGRAM
     * ------------------------------------------------------------------------ */
    function insertStickyCalloutToPaper(kind, customTitle) {
        const presets = {
            exception: { icon: '⚠️', label: 'NGOẠI LỆ CẦN NHỚ', bg: 'rgba(254, 243, 199, 0.88)', border: '#d97706', hdr: '#b45309' },
            tip:       { icon: '💡', label: 'MẸO NHỚ NHANH',   bg: 'rgba(224, 242, 254, 0.88)', border: '#0284c7', hdr: '#0369a1' },
            cond:      { icon: '🔥', label: 'ĐIỀU KIỆN PHẢN ỨNG', bg: 'rgba(255, 228, 230, 0.88)', border: '#e11d48', hdr: '#be123c' },
            focus:     { icon: '⭐', label: 'TRỌNG TÂM THI',    bg: 'rgba(209, 250, 229, 0.88)', border: '#059669', hdr: '#047857' }
        };
        const p = presets[kind] || presets.tip;
        const title = `${p.icon} ${(customTitle || p.label).trim()}`;
        const dpr = 2, w = 440, h = 148;
        const cvs = document.createElement('canvas');
        cvs.width = w * dpr; cvs.height = h * dpr;
        const g = cvs.getContext('2d');
        g.scale(dpr, dpr);

        g.fillStyle = p.bg;
        g.beginPath(); g.roundRect(3, 3, w - 6, h - 6, 14); g.fill();
        g.strokeStyle = p.border; g.lineWidth = 2.2; g.stroke();
        // Thanh nhấn bên trái
        g.fillStyle = p.border;
        g.beginPath(); g.roundRect(3, 3, 9, h - 6, [14, 0, 0, 14]); g.fill();
        // Tiêu đề
        g.fillStyle = p.hdr;
        g.font = '800 15px "Inter", -apple-system, sans-serif';
        g.textBaseline = 'top';
        g.fillText(title, 22, 14);
        // Đường kẻ mờ phân cách
        g.strokeStyle = p.border; g.globalAlpha = 0.25; g.lineWidth = 1;
        g.beginPath(); g.moveTo(22, 38); g.lineTo(w - 18, 38); g.stroke();

        if (typeof insertDataUrlImageToPage === 'function') {
            insertDataUrlImageToPage(cvs.toDataURL('image/png'), w, h, { maxW: Math.min(440, A4_WIDTH * 0.72) });
            if (typeof closeInsertTableModal === 'function') closeInsertTableModal();
            if (typeof showGestureToast === 'function') showGestureToast('📌 Đã chèn Thẻ Ghi Chú — bấm Khóa rồi viết tay trực tiếp lên thẻ!');
        }
    }

    function insertStudyBannerToPaper(text, styleId = 'ribbon_sky') {
        const label = String(text || 'CHUYÊN ĐỀ HÓA HỌC').trim();
        const styles = {
            ribbon_sky:  { bg1: '#0284c7', bg2: '#38bdf8', txt: '#ffffff' },
            ribbon_rose: { bg1: '#e11d48', bg2: '#fb7185', txt: '#ffffff' },
            ribbon_mint: { bg1: '#059669', bg2: '#34d399', txt: '#ffffff' },
            highlight:   { bg1: '#fef08a', bg2: '#fde047', txt: '#0f172a' }
        };
        const st = styles[styleId] || styles.ribbon_sky;
        const dpr = 2;
        const tmp = document.createElement('canvas').getContext('2d');
        tmp.font = '900 22px "Inter", -apple-system, sans-serif';
        const tw = Math.ceil(tmp.measureText(label).width);
        const w = Math.max(280, Math.min(680, tw + 76));
        const h = 56;
        const cvs = document.createElement('canvas');
        cvs.width = w * dpr; cvs.height = h * dpr;
        const g = cvs.getContext('2d');
        g.scale(dpr, dpr);

        const grad = g.createLinearGradient(0, 0, w, 0);
        grad.addColorStop(0, st.bg1);
        grad.addColorStop(1, st.bg2);
        g.fillStyle = grad;
        g.beginPath();
        g.roundRect(4, 4, w - 8, h - 8, 14);
        g.fill();
        g.fillStyle = st.txt;
        g.font = '900 22px "Inter", -apple-system, sans-serif';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText(label, w / 2, h / 2 + 1);

        if (typeof insertDataUrlImageToPage === 'function') {
            insertDataUrlImageToPage(cvs.toDataURL('image/png'), w, h, { maxW: Math.min(580, A4_WIDTH * 0.84) });
            if (typeof closeInsertTableModal === 'function') closeInsertTableModal();
            if (typeof showGestureToast === 'function') showGestureToast('✨ Đã chèn Banner Tiêu Đề lên giấy A4!');
        }
    }

    /* ------------------------------------------------------------------------
     * 8. TÁCH NỀN TRẮNG TỰ ĐỘNG CHO ẢNH ĐỀ BÀI (#imageFloatingBar)
     * ------------------------------------------------------------------------ */
    function removeWhiteBgFromSelectedImage() {
        const im = typeof getSelectedImageObj === 'function' ? getSelectedImageObj() : null;
        if (!im || !im.src) {
            if (typeof showGestureToast === 'function') showGestureToast('Hãy chọn 1 ảnh trên giấy trước khi tách nền.');
            return;
        }
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => {
            try {
                const cvs = document.createElement('canvas');
                cvs.width = img.naturalWidth || img.width;
                cvs.height = img.naturalHeight || img.height;
                const g = cvs.getContext('2d');
                g.drawImage(img, 0, 0);
                const idata = g.getImageData(0, 0, cvs.width, cvs.height);
                const d = idata.data;
                for (let i = 0; i < d.length; i += 4) {
                    const r = d[i], gr = d[i + 1], b = d[i + 2], a = d[i + 3];
                    if (a === 0) continue;
                    const lum = 0.299 * r + 0.587 * gr + 0.114 * b;
                    const sat = Math.max(r, gr, b) - Math.min(r, gr, b);
                    if (lum > 235 && sat < 24) {
                        d[i + 3] = 0;
                    } else if (lum > 195 && sat < 28) {
                        const factor = Math.max(0, Math.min(1, (235 - lum) / 40));
                        d[i + 3] = Math.round(a * factor);
                    }
                }
                g.putImageData(idata, 0, 0);
                if (typeof saveHistorySnapshot === 'function') saveHistorySnapshot();
                im.src = cvs.toDataURL('image/png');
                if (typeof imageObjCache !== 'undefined' && imageObjCache?.delete) imageObjCache.delete(im.id);
                if (typeof invalidateInkBaseLayerCache === 'function') invalidateInkBaseLayerCache();
                if (typeof persistLibrary === 'function') persistLibrary();
                if (typeof renderAll === 'function') renderAll();
                if (typeof showGestureToast === 'function') showGestureToast('🪄 Đã tách nền trắng trong suốt cho ảnh đề bài!');
            } catch (err) {
                if (typeof showGestureToast === 'function') showGestureToast('Không thể tách nền ảnh này.');
            }
        };
        img.src = im.src;
    }

    /* ------------------------------------------------------------------------
     * 9. ĐỒNG HỒ POMODORO & ĐẾM NGƯỢC LÀM ĐỀ THI
     * ------------------------------------------------------------------------ */
    let timerInterval = null;
    let timerRemainSec = 25 * 60;
    let timerPresetSec = 25 * 60;
    let timerRunning = false;

    function playGentleTimerChime() {
        try {
            const AC = window.AudioContext || window.webkitAudioContext;
            if (!AC) return;
            const ac = new AC();
            [523.25, 659.25, 783.99].forEach((freq, idx) => {
                const osc = ac.createOscillator();
                const gain = ac.createGain();
                osc.type = 'sine';
                osc.frequency.value = freq;
                gain.gain.setValueAtTime(0.08, ac.currentTime + idx * 0.16);
                gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + idx * 0.16 + 0.5);
                osc.connect(gain); gain.connect(ac.destination);
                osc.start(ac.currentTime + idx * 0.16);
                osc.stop(ac.currentTime + idx * 0.16 + 0.55);
            });
        } catch (_) {}
    }

    function updateStudyTimerUI() {
        const lbl = document.getElementById('studyTimerDisplay');
        const btn = document.getElementById('studyTimerPlayBtn');
        const mins = Math.floor(timerRemainSec / 60);
        const secs = timerRemainSec % 60;
        if (lbl) lbl.textContent = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
        if (btn) btn.textContent = timerRunning ? '⏸' : '▶';
    }

    function toggleStudyTimerWidget(forceShow) {
        const el = document.getElementById('studyTimerWidget');
        if (!el) return;
        const show = typeof forceShow === 'boolean' ? forceShow : el.classList.contains('hidden');
        el.classList.toggle('hidden', !show);
        updateStudyTimerUI();
    }

    function setStudyTimerMinutes(mins) {
        timerRunning = false;
        if (timerInterval) { clearInterval(timerInterval); timerInterval = null; }
        timerPresetSec = Math.max(1, Number(mins) || 25) * 60;
        timerRemainSec = timerPresetSec;
        updateStudyTimerUI();
    }

    function toggleStudyTimerRun() {
        if (timerRunning) {
            timerRunning = false;
            if (timerInterval) { clearInterval(timerInterval); timerInterval = null; }
        } else {
            if (timerRemainSec <= 0) timerRemainSec = timerPresetSec;
            timerRunning = true;
            timerInterval = setInterval(() => {
                timerRemainSec = Math.max(0, timerRemainSec - 1);
                updateStudyTimerUI();
                if (timerRemainSec === 0) {
                    timerRunning = false;
                    clearInterval(timerInterval); timerInterval = null;
                    playGentleTimerChime();
                    if (typeof showGestureToast === 'function') showGestureToast('⏰ Hết giờ làm bài / Pomodoro!');
                }
            }, 1000);
        }
        updateStudyTimerUI();
    }

    function resetStudyTimer() {
        timerRunning = false;
        if (timerInterval) { clearInterval(timerInterval); timerInterval = null; }
        timerRemainSec = timerPresetSec;
        updateStudyTimerUI();
    }

    /* ------------------------------------------------------------------------
     * 10. THƯỚC KẺ ẢO TRÊN GIẤY (VIRTUAL RULER + KẺ ĐƯỜNG THẲNG THEO THƯỚC)
     * ------------------------------------------------------------------------ */
    const rulerState = { active: false, x: 240, y: 240, angleDeg: 0, width: 420 };

    function syncVirtualRulerDOM() {
        const el = document.getElementById('virtualRulerOverlay');
        if (!el) return;
        el.classList.toggle('hidden', !rulerState.active);
        el.style.left = `${Math.round(rulerState.x)}px`;
        el.style.top = `${Math.round(rulerState.y)}px`;
        el.style.width = `${rulerState.width}px`;
        el.style.transform = `translate(-50%, -50%) rotate(${rulerState.angleDeg}deg)`;
        const angLbl = document.getElementById('virtualRulerAngleLbl');
        if (angLbl) angLbl.textContent = `${rulerState.angleDeg}°`;
    }

    function toggleVirtualRuler(forceState) {
        rulerState.active = typeof forceState === 'boolean' ? forceState : !rulerState.active;
        if (rulerState.active) {
            rulerState.x = Math.round((window.innerWidth || 1000) * 0.5);
            rulerState.y = Math.round((window.innerHeight || 700) * 0.52);
        }
        syncVirtualRulerDOM();
    }

    function rotateVirtualRuler(deg, isDelta = false) {
        let next = isDelta ? (rulerState.angleDeg + deg) : deg;
        next = ((next % 360) + 360) % 360;
        if (next > 180) next -= 360;
        rulerState.angleDeg = Math.round(next);
        syncVirtualRulerDOM();
    }

    function startVirtualRulerDrag(ev) {
        if (!ev) return;
        ev.preventDefault?.();
        ev.stopPropagation?.();
        const sx = ev.clientX, sy = ev.clientY, bx = rulerState.x, by = rulerState.y;
        const onMove = (me) => {
            rulerState.x = Math.max(80, Math.min((window.innerWidth || 1200) - 80, bx + (me.clientX - sx)));
            rulerState.y = Math.max(110, Math.min((window.innerHeight || 800) - 50, by + (me.clientY - sy)));
            syncVirtualRulerDOM();
        };
        const onUp = () => {
            window.removeEventListener('pointermove', onMove);
            window.removeEventListener('pointerup', onUp);
        };
        window.addEventListener('pointermove', onMove);
        window.addEventListener('pointerup', onUp);
    }

    function drawLineAlongVirtualRuler() {
        const el = document.getElementById('virtualRulerOverlay');
        const doc = typeof getDocState === 'function' ? getDocState() : null;
        if (!el || !doc || typeof screenToWorld !== 'function') return;
        const rad = (rulerState.angleDeg * Math.PI) / 180;
        const halfW = rulerState.width * 0.46;
        const halfH = 26;
        const cos = Math.cos(rad), sin = Math.sin(rad);
        // Mép trên cây thước trong tọa độ màn hình
        const topCx = rulerState.x + sin * halfH;
        const topCy = rulerState.y - cos * halfH;
        const p1 = screenToWorld(topCx - cos * halfW, topCy - sin * halfW);
        const p2 = screenToWorld(topCx + cos * halfW, topCy + sin * halfW);
        if (typeof saveHistorySnapshot === 'function') saveHistorySnapshot();
        if (!Array.isArray(doc.inkStrokes)) doc.inkStrokes = [];
        doc.inkStrokes.push({
            mode: 'ink',
            penStyle: 'ballpoint',
            color: (typeof penColor === 'string' && penColor) ? penColor : '#0f172a',
            width: (typeof strokeWidth === 'number' && strokeWidth > 0) ? strokeWidth : 2.8,
            opacity: 1,
            points: [p1, p2],
            _preSmoothed: true
        });
        if (typeof invalidateInkBaseLayerCache === 'function') invalidateInkBaseLayerCache();
        if (typeof persistLibrary === 'function') persistLibrary();
        if (typeof renderAll === 'function') renderAll();
        if (typeof showGestureToast === 'function') showGestureToast(`📏 Đã kẻ đường thẳng ${rulerState.angleDeg}° dọc mép thước!`);
    }

    /* ------------------------------------------------------------------------
     * 11. ĐÁNH DẤU & MỤC LỤC TRANG (BOOKMARKS)
     * ------------------------------------------------------------------------ */
    function openBookmarksModal() {
        closeAllPopovers?.();
        renderBookmarksModalBody();
        document.getElementById('bookmarksModal')?.classList?.remove('hidden');
    }

    function closeBookmarksModal() {
        document.getElementById('bookmarksModal')?.classList?.add('hidden');
    }

    function saveCurrentPageBookmark() {
        const nb = typeof getActiveNotebook === 'function' ? getActiveNotebook() : null;
        if (!nb || !Array.isArray(nb.pages)) return;
        const idx = nb.activePageIndex || 0;
        const pg = nb.pages[idx];
        if (!pg) return;
        const inp = document.getElementById('bookmarkPageTitleInput');
        const txt = String(inp?.value || '').trim();
        pg.bookmarkTitle = txt || `Trang ${idx + 1} (Đánh dấu)`;
        if (typeof persistLibrary === 'function') persistLibrary();
        renderBookmarksModalBody();
        if (typeof showGestureToast === 'function') showGestureToast(`🔖 Đã gắn nhãn Trang ${idx + 1}: "${pg.bookmarkTitle}"`);
    }

    function removePageBookmark(pageIdx) {
        const nb = typeof getActiveNotebook === 'function' ? getActiveNotebook() : null;
        if (!nb || !nb.pages?.[pageIdx]) return;
        delete nb.pages[pageIdx].bookmarkTitle;
        if (typeof persistLibrary === 'function') persistLibrary();
        renderBookmarksModalBody();
    }

    function jumpToBookmarkedPage(pageIdx) {
        closeBookmarksModal();
        if (typeof switchToPage === 'function') switchToPage(pageIdx);
    }

    function renderBookmarksModalBody() {
        const nb = typeof getActiveNotebook === 'function' ? getActiveNotebook() : null;
        const listEl = document.getElementById('bookmarksListContainer');
        const curLbl = document.getElementById('bookmarkCurrentPageLbl');
        const inp = document.getElementById('bookmarkPageTitleInput');
        if (!nb || !listEl) return;
        const curIdx = nb.activePageIndex || 0;
        if (curLbl) curLbl.textContent = `Trang hiện tại: Trang ${curIdx + 1}/${nb.pages.length}`;
        if (inp) inp.value = nb.pages[curIdx]?.bookmarkTitle || '';

        const items = [];
        nb.pages.forEach((p, idx) => {
            if (p && p.bookmarkTitle) items.push({ idx, title: p.bookmarkTitle });
        });
        if (!items.length) {
            listEl.innerHTML = '<div class="text-center py-6 text-slate-400">Chưa có trang nào được đánh dấu trong quyển sổ này.</div>';
            return;
        }
        listEl.innerHTML = items.map(it => `
            <div class="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-black/20 border border-slate-700/70 hover:border-sky-400/50 transition">
                <button type="button" onclick="jumpToBookmarkedPage(${it.idx})" class="flex-1 text-left flex items-center gap-2 min-w-0">
                    <span class="px-2 py-0.5 rounded-md bg-sky-500/20 text-sky-300 font-extrabold text-[10.5px] shrink-0">Tr. ${it.idx + 1}</span>
                    <span class="font-bold text-slate-100 truncate">${escHtml(it.title)}</span>
                </button>
                <button type="button" onclick="removePageBookmark(${it.idx})" class="w-7 h-7 rounded-lg bg-rose-500/15 hover:bg-rose-500/30 text-rose-300 text-xs font-bold shrink-0" title="Bỏ đánh dấu">✕</button>
            </div>
        `).join('');
    }

    /* ------------------------------------------------------------------------
     * 12. FLASHCARD ÔN PHẢN ỨNG & CƠ CHẾ (LẬT THẺ 2 MẶT)
     * ------------------------------------------------------------------------ */
    let fcIndex = 0;
    let fcFlipped = false;

    function ensureFlashcardsDeck() {
        if (typeof appLibrary === 'undefined' || !appLibrary) return [];
        if (!Array.isArray(appLibrary.flashcards) || !appLibrary.flashcards.length) {
            appLibrary.flashcards = [
                { id: 'fc1', front: 'Fe + O₂ (t°) → ?', back: '3Fe + 2O₂ → Fe₃O₄ (oxit sắt từ)', mastered: false },
                { id: 'fc2', front: 'Nhận biết ion Fe³⁺ bằng KSCN?', back: 'Tạo phức [Fe(SCN)]²⁺ màu đỏ máu đặc trưng', mastered: false },
                { id: 'fc3', front: 'Kim loại duy nhất phản ứng với S ở nhiệt độ thường?', back: 'Thủy ngân (Hg): Hg + S → HgS (dùng bột S khử độc Hg)', mastered: false },
                { id: 'fc4', front: 'Cặp Fe³⁺/Fe²⁺ đứng ở đâu trong dãy điện hóa?', back: 'Đứng giữa Cu²⁺/Cu (+0.34V) và Ag⁺/Ag (+0.80V) → Fe³⁺ oxi hóa được Cu!', mastered: false }
            ];
        }
        return appLibrary.flashcards;
    }

    function openFlashcardsModal() {
        closeAllPopovers?.();
        fcFlipped = false;
        renderFlashcardsModal();
        document.getElementById('flashcardsModal')?.classList?.remove('hidden');
    }

    function closeFlashcardsModal() {
        document.getElementById('flashcardsModal')?.classList?.add('hidden');
    }

    function addNewFlashcard(frontText, backText) {
        const deck = ensureFlashcardsDeck();
        const f = String(frontText ?? document.getElementById('fcFrontInput')?.value ?? '').trim();
        const b = String(backText ?? document.getElementById('fcBackInput')?.value ?? '').trim();
        if (!f || !b) {
            if (typeof showGestureToast === 'function') showGestureToast('Nhập đủ Mặt trước (câu hỏi) và Mặt sau (đáp án) nhé!');
            return;
        }
        deck.unshift({ id: genId('fc'), front: f, back: b, mastered: false });
        fcIndex = 0;
        fcFlipped = false;
        const fi = document.getElementById('fcFrontInput');
        const bi = document.getElementById('fcBackInput');
        if (fi) fi.value = '';
        if (bi) bi.value = '';
        if (typeof persistLibrary === 'function') persistLibrary();
        renderFlashcardsModal();
        if (typeof showGestureToast === 'function') showGestureToast('🃏 Đã thêm thẻ Flashcard mới!');
    }

    function flipCurrentFlashcard() {
        fcFlipped = !fcFlipped;
        renderFlashcardsModal();
    }

    function stepFlashcard(delta) {
        const deck = ensureFlashcardsDeck();
        if (!deck.length) return;
        fcIndex = (fcIndex + delta + deck.length) % deck.length;
        fcFlipped = false;
        renderFlashcardsModal();
    }

    function toggleMasteredFlashcard() {
        const deck = ensureFlashcardsDeck();
        if (!deck[fcIndex]) return;
        deck[fcIndex].mastered = !deck[fcIndex].mastered;
        if (typeof persistLibrary === 'function') persistLibrary();
        renderFlashcardsModal();
    }

    function deleteCurrentFlashcard() {
        const deck = ensureFlashcardsDeck();
        if (!deck.length) return;
        deck.splice(fcIndex, 1);
        fcIndex = Math.max(0, Math.min(fcIndex, deck.length - 1));
        fcFlipped = false;
        if (typeof persistLibrary === 'function') persistLibrary();
        renderFlashcardsModal();
    }

    function renderFlashcardsModal() {
        const deck = ensureFlashcardsDeck();
        const cardBox = document.getElementById('fcActiveCardBox');
        const progLbl = document.getElementById('fcProgressLbl');
        const mBtn = document.getElementById('fcMasteredBtn');
        if (!cardBox) return;
        if (!deck.length) {
            if (progLbl) progLbl.textContent = '0 / 0 thẻ';
            cardBox.innerHTML = '<div class="text-slate-400">Chưa có thẻ nào — hãy thêm thẻ mới bên dưới!</div>';
            return;
        }
        fcIndex = Math.max(0, Math.min(fcIndex, deck.length - 1));
        const cur = deck[fcIndex];
        const masteredCount = deck.filter(d => d.mastered).length;
        if (progLbl) progLbl.textContent = `Thẻ ${fcIndex + 1}/${deck.length} · Đã thuộc ${masteredCount}/${deck.length}`;
        if (mBtn) {
            mBtn.textContent = cur.mastered ? '✅ Đã thuộc' : '⬜ Đánh dấu đã thuộc';
            mBtn.classList.toggle('active', !!cur.mastered);
        }
        cardBox.innerHTML = `
            <div class="text-[10.5px] font-extrabold uppercase tracking-wider mb-2 ${fcFlipped ? 'text-emerald-300' : 'text-sky-300'}">
                ${fcFlipped ? '✨ ĐÁP ÁN / CƠ CHẾ (Bấm để lật lại)' : '❓ CÂU HỎI / PHẢN ỨNG (Bấm vào thẻ để xem đáp án)'}
            </div>
            <div class="text-base sm:text-lg font-extrabold text-white leading-relaxed">${escHtml(fcFlipped ? cur.back : cur.front)}</div>
        `;
    }

    /* ------------------------------------------------------------------------
     * 13. GIAO DIỆN TRỢ LÝ HÓA HỌC TOÀN NĂNG (5 TABS)
     * ------------------------------------------------------------------------ */
    let chemAssistantTab = 'balance';
    let chemColorCat = 'all';
    let chemColorQuery = '';
    let alphaPairA = 14; // Cu2+/Cu
    let alphaPairB = 16; // Fe3+/Fe2+

    function openChemAssistantModal(defaultTab) {
        closeAllPopovers?.();
        if (defaultTab) chemAssistantTab = defaultTab;
        document.getElementById('chemAssistantModal')?.classList?.remove('hidden');
        switchChemAssistantTab(chemAssistantTab);
    }

    function closeChemAssistantModal() {
        document.getElementById('chemAssistantModal')?.classList?.add('hidden');
    }

    function switchChemAssistantTab(tab) {
        chemAssistantTab = tab || 'balance';
        ['balance', 'analyze', 'colors', 'alpha', 'smiles'].forEach(t => {
            document.getElementById('caTabBtn_' + t)?.classList?.toggle('active', t === chemAssistantTab);
            document.getElementById('caPanel_' + t)?.classList?.toggle('hidden', t !== chemAssistantTab);
        });
        if (chemAssistantTab === 'colors') renderChemColorsGrid();
        if (chemAssistantTab === 'alpha') renderAlphaRulePanel();
        if (chemAssistantTab === 'smiles') renderSmilesPresetsGrid();
        if (chemAssistantTab === 'analyze') renderPageMoleculeScanResults();
    }

    function runEquationBalancerUI(presetEq) {
        const inp = document.getElementById('caBalanceInput');
        if (presetEq && inp) inp.value = presetEq;
        const val = inp?.value || '';
        const out = document.getElementById('caBalanceResultBox');
        if (!out) return;
        const res = balanceChemEquation(val);
        if (!res.ok) {
            out.innerHTML = `<div class="p-3 rounded-xl bg-rose-500/15 border border-rose-400/40 text-rose-200 font-bold">${escHtml(res.error)}</div>`;
            return;
        }
        const safeEq = res.equation.replace(/'/g, "\\'");
        const safeQ = (res.leftStr + ' → ?').replace(/'/g, "\\'");
        out.innerHTML = `
            <div class="p-3.5 rounded-2xl bg-emerald-500/15 border border-emerald-400/45 space-y-2.5">
                <div class="text-[10.5px] font-extrabold text-emerald-300 uppercase">✓ Đã cân bằng chính xác</div>
                <div class="text-base sm:text-lg font-black text-white select-all break-words">${escHtml(res.equation)}</div>
                <div class="flex flex-wrap gap-2">
                    <button type="button" onclick="dropBalancedEquationToPaper('${safeEq}')" class="px-3 py-1.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-extrabold text-[11px]">📌 Thả ra giấy A4</button>
                    <button type="button" onclick="navigator.clipboard?.writeText('${safeEq}'); showGestureToast?.('📋 Đã copy phương trình!');" class="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-100 font-bold text-[11px]">📋 Copy</button>
                    <button type="button" onclick="addNewFlashcard('${safeQ}', '${safeEq}')" class="px-3 py-1.5 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/40 text-sky-200 font-bold text-[11px]">🃏 Lưu Flashcard</button>
                </div>
            </div>
        `;
    }

    function runFormulaAnalyzerUI(presetF) {
        const inp = document.getElementById('caFormulaInput');
        if (presetF && inp) inp.value = presetF;
        const out = document.getElementById('caFormulaResultBox');
        if (!out) return;
        const res = analyzeChemFormula(inp?.value || '');
        if (!res.ok) {
            out.innerHTML = `<div class="p-3 rounded-xl bg-rose-500/15 border border-rose-400/40 text-rose-200 font-bold">${escHtml(res.error)}</div>`;
            return;
        }
        const pctStr = res.rows.map(r => `%${r.el} = ${r.pct.toFixed(2)}%`).join(' · ');
        const dropLines = [
            `CTPT: ${res.pretty}   |   M = ${res.mass.toFixed(2)} g/mol`,
            ...(res.kVal !== null ? [`Độ bất bão hòa k = ${res.kVal} (${res.kHint})`] : []),
            pctStr
        ];
        window._lastAnalyzedDropLines = dropLines;
        out.innerHTML = `
            <div class="p-3.5 rounded-2xl bg-sky-500/12 border border-sky-400/40 space-y-2">
                <div class="flex items-center justify-between flex-wrap gap-2">
                    <div class="text-base font-black text-white">${escHtml(res.pretty)}</div>
                    <div class="px-2.5 py-0.5 rounded-lg bg-emerald-500/20 text-emerald-300 font-extrabold text-xs">M = ${res.mass.toFixed(2)} g/mol</div>
                </div>
                ${res.kVal !== null ? `<div class="p-2 rounded-xl bg-black/20 text-[11.5px] text-amber-200"><b>Độ bất bão hòa k = ${res.kVal}</b> — ${escHtml(res.kHint)}</div>` : ''}
                <div class="flex flex-wrap gap-1.5">
                    ${res.rows.map(r => `<span class="px-2 py-1 rounded-lg bg-slate-800/90 border border-slate-700 text-[11px] font-bold text-slate-200">${r.el} (${r.n}): <b class="text-sky-300">${r.pct.toFixed(2)}%</b></span>`).join('')}
                </div>
                <button type="button" onclick="dropLastFormulaAnalysisToPaper()" class="px-3 py-1.5 rounded-xl bg-sky-400 hover:bg-sky-300 text-slate-950 font-extrabold text-[11px]">📌 Thả thẻ kết quả ra giấy A4</button>
            </div>
        `;
    }

    function dropLastFormulaAnalysisToPaper() {
        if (!Array.isArray(window._lastAnalyzedDropLines)) return;
        const { dataUrl, natW, natH } = renderTextCardDataUrl('🧪 PHÂN TÍCH CÔNG THỨC', window._lastAnalyzedDropLines, '#0284c7', 'rgba(240, 249, 255, 0.94)');
        if (typeof insertDataUrlImageToPage === 'function') {
            insertDataUrlImageToPage(dataUrl, natW, natH, { maxW: Math.min(520, A4_WIDTH * 0.8) });
            closeChemAssistantModal();
        }
    }

    function renderPageMoleculeScanResults() {
        const box = document.getElementById('caPageScanBox');
        if (!box) return;
        const comps = scanActivePageMolecules();
        if (!comps.length) {
            box.innerHTML = '<div class="text-[11px] text-slate-400">Trang hiện tại chưa có phân tử vẽ bằng công cụ Mạch C / Vòng.</div>';
            return;
        }
        box.innerHTML = comps.map((m, idx) => `
            <div class="flex items-center justify-between gap-2 p-2 rounded-xl bg-black/25 border border-slate-700/70">
                <div class="text-[11.5px]">
                    <b class="text-white">#${idx + 1}: ${escHtml(m.pretty)}</b>
                    <span class="text-emerald-300 font-bold ml-1.5">M = ${m.mass.toFixed(2)}</span>
                    ${m.kVal !== null ? `<span class="text-amber-300 font-bold ml-1.5">k = ${m.kVal}</span>` : ''}
                </div>
                <button type="button" onclick="dropScannedMoleculeLabel('${m.formula}')" class="px-2.5 py-1 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/35 text-emerald-300 font-bold text-[10.5px]">📌 Thả nhãn</button>
            </div>
        `).join('');
    }

    function dropScannedMoleculeLabel(formula) {
        const res = analyzeChemFormula(formula);
        if (!res.ok) return;
        const line = `${res.pretty}  |  M = ${res.mass.toFixed(2)}${res.kVal !== null ? `  |  k = ${res.kVal}` : ''}`;
        const { dataUrl, natW, natH } = renderTextCardDataUrl('', [line], '#059669', 'rgba(236, 253, 245, 0.94)');
        if (typeof insertDataUrlImageToPage === 'function') {
            insertDataUrlImageToPage(dataUrl, natW, natH, { maxW: 360 });
            closeChemAssistantModal();
        }
    }

    function setChemColorFilter(cat, q) {
        if (typeof cat === 'string') chemColorCat = cat;
        if (typeof q === 'string') chemColorQuery = q;
        ['all', 'kt', 'dd', 'fl', 'ph'].forEach(c => document.getElementById('caColCat_' + c)?.classList?.toggle('active', c === chemColorCat));
        renderChemColorsGrid();
    }

    function renderChemColorsGrid() {
        const grid = document.getElementById('caColorsGrid');
        if (!grid) return;
        const q = chemColorQuery.trim().toLowerCase();
        const list = CHEM_COLORS_DB.filter(item => {
            if (chemColorCat !== 'all' && item.cat !== chemColorCat) return false;
            if (q && !item.name.toLowerCase().includes(q) && !item.desc.toLowerCase().includes(q)) return false;
            return true;
        });
        grid.innerHTML = list.map((it, idx) => `
            <button type="button" onclick="dropChemColorCardToPaper('${escHtml(it.name)}', '${escHtml(it.desc)}', '${it.hex}')" class="p-2 rounded-xl bg-black/25 hover:bg-white/10 border border-slate-700/80 flex items-center gap-2.5 text-left transition">
                <span class="w-8 h-8 rounded-lg shrink-0 border border-white/25 shadow-inner" style="background:${it.hex};"></span>
                <div class="min-w-0">
                    <div class="font-extrabold text-[11.5px] text-white truncate">${escHtml(it.name)}</div>
                    <div class="text-[10px] text-slate-300 truncate">${escHtml(it.desc)}</div>
                </div>
            </button>
        `).join('') || '<div class="col-span-2 text-center py-4 text-slate-400">Không tìm thấy chất phù hợp.</div>';
    }

    function dropChemColorCardToPaper(name, desc, hex) {
        const dpr = 2, w = 320, h = 58;
        const cvs = document.createElement('canvas');
        cvs.width = w * dpr; cvs.height = h * dpr;
        const g = cvs.getContext('2d');
        g.scale(dpr, dpr);
        g.fillStyle = 'rgba(255,255,255,0.95)';
        g.beginPath(); g.roundRect(2, 2, w - 4, h - 4, 12); g.fill();
        g.strokeStyle = '#64748b'; g.lineWidth = 1.6; g.stroke();
        g.fillStyle = hex;
        g.beginPath(); g.roundRect(12, 11, 36, 36, 9); g.fill();
        g.strokeStyle = 'rgba(15,23,42,0.25)'; g.lineWidth = 1.2; g.stroke();
        g.fillStyle = '#0f172a';
        g.font = '800 15px "Inter", -apple-system, sans-serif';
        g.textBaseline = 'top';
        g.fillText(name, 58, 12);
        g.fillStyle = '#334155';
        g.font = '600 12.5px "Inter", -apple-system, sans-serif';
        g.fillText(desc, 58, 33);
        if (typeof insertDataUrlImageToPage === 'function') {
            insertDataUrlImageToPage(cvs.toDataURL('image/png'), w, h, { maxW: 300 });
            closeChemAssistantModal();
            if (typeof showGestureToast === 'function') showGestureToast(`🌈 Đã thả thẻ màu ${name} ra giấy!`);
        }
    }

    function renderAlphaRulePanel() {
        const selA = document.getElementById('caAlphaSelA');
        const selB = document.getElementById('caAlphaSelB');
        const resBox = document.getElementById('caAlphaResultBox');
        if (!selA || !selB || !resBox) return;
        if (!selA.options.length) {
            const optsHtml = ELECTROCHEM_SERIES.map((p, i) => `<option value="${i}">${p.ox} / ${p.red} (E° = ${p.e0 >= 0 ? '+' : ''}${p.e0.toFixed(2)}V)</option>`).join('');
            selA.innerHTML = optsHtml;
            selB.innerHTML = optsHtml;
            selA.value = String(alphaPairA);
            selB.value = String(alphaPairB);
        }
        alphaPairA = Number(selA.value);
        alphaPairB = Number(selB.value);
        const pA = ELECTROCHEM_SERIES[alphaPairA];
        const pB = ELECTROCHEM_SERIES[alphaPairB];
        if (!pA || !pB || alphaPairA === alphaPairB) {
            resBox.innerHTML = '<div class="p-3 rounded-xl bg-amber-500/15 text-amber-200 font-bold">Hãy chọn 2 cặp oxi hóa – khử khác nhau để áp dụng quy tắc α.</div>';
            return;
        }
        const leftP = pA.e0 < pB.e0 ? pA : pB;
        const rightP = pA.e0 < pB.e0 ? pB : pA;
        const dE = (rightP.e0 - leftP.e0).toFixed(2);
        const rxn = `${rightP.ox} + ${leftP.red} → ${rightP.red} + ${leftP.ox}`;
        window._lastAlphaData = { leftP, rightP, dE, rxn };

        resBox.innerHTML = `
            <div class="p-3.5 rounded-2xl bg-indigo-500/15 border border-indigo-400/40 space-y-2.5">
                <div class="flex items-center justify-between flex-wrap gap-2">
                    <span class="text-[11px] font-extrabold text-indigo-300">⚡ QUY TẮC ALPHA (α)</span>
                    <span class="px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-300 font-extrabold text-[11px]">ΔE° = +${dE} V > 0 (Tự xảy ra)</span>
                </div>
                <div class="grid grid-cols-2 gap-3 text-center p-2.5 rounded-xl bg-black/25">
                    <div>
                        <div class="text-sm font-black text-sky-300">${leftP.ox}</div>
                        <div class="h-px bg-slate-600 my-1"></div>
                        <div class="text-sm font-black text-emerald-300">${leftP.red}</div>
                        <div class="text-[10px] text-slate-400 mt-0.5">E° = ${leftP.e0 >= 0 ? '+' : ''}${leftP.e0.toFixed(2)}V</div>
                    </div>
                    <div>
                        <div class="text-sm font-black text-rose-300">${rightP.ox}</div>
                        <div class="h-px bg-slate-600 my-1"></div>
                        <div class="text-sm font-black text-amber-300">${rightP.red}</div>
                        <div class="text-[10px] text-slate-400 mt-0.5">E° = ${rightP.e0 >= 0 ? '+' : ''}${rightP.e0.toFixed(2)}V</div>
                    </div>
                </div>
                <div class="text-sm font-black text-white text-center">${escHtml(rxn)}</div>
                <button type="button" onclick="dropAlphaDiagramToPaper()" class="w-full h-9 rounded-xl bg-indigo-400 hover:bg-indigo-300 text-slate-950 font-extrabold text-xs">📌 Thả sơ đồ Quy tắc α ra giấy A4</button>
            </div>
        `;
    }

    function dropAlphaDiagramToPaper() {
        const d = window._lastAlphaData;
        if (!d) return;
        const lines = [
            `Cặp 1: ${d.leftP.ox}/${d.leftP.red} (${d.leftP.e0}V)   <   Cặp 2: ${d.rightP.ox}/${d.rightP.red} (${d.rightP.e0 >= 0 ? '+' : ''}${d.rightP.e0}V)`,
            `Phản ứng (α):  ${d.rxn}   (ΔE° = +${d.dE} V)`
        ];
        const { dataUrl, natW, natH } = renderTextCardDataUrl('⚡ QUY TẮC ALPHA (α)', lines, '#4f46e5', 'rgba(238, 242, 255, 0.94)');
        if (typeof insertDataUrlImageToPage === 'function') {
            insertDataUrlImageToPage(dataUrl, natW, natH, { maxW: Math.min(540, A4_WIDTH * 0.82) });
            closeChemAssistantModal();
        }
    }

    function renderSmilesPresetsGrid() {
        const box = document.getElementById('caSmilesPresetsGrid');
        if (!box) return;
        box.innerHTML = Object.entries(PRESET_MOLECULES).map(([k, v]) => `
            <button type="button" onclick="runSmilesInsertUI('${v.smiles}', '${escHtml(v.name)}')" class="px-2.5 py-1.5 rounded-xl bg-black/25 hover:bg-sky-500/20 border border-slate-700/80 hover:border-sky-400/50 text-left transition">
                <div class="font-bold text-[11px] text-white truncate">${escHtml(v.name)}</div>
                <div class="text-[9.5px] text-sky-300 font-mono truncate">${escHtml(v.smiles)}</div>
            </button>
        `).join('');
    }

    function runSmilesInsertUI(presetSmiles, labelName) {
        const inp = document.getElementById('caSmilesInput');
        const q = presetSmiles || inp?.value || '';
        const ok = insertMoleculeFromSmilesOrName(q);
        if (ok) {
            closeChemAssistantModal();
            if (typeof showGestureToast === 'function') showGestureToast(`🧬 Đã vẽ phân tử ${labelName || q} ra giấy A4!`);
        } else {
            if (typeof showGestureToast === 'function') showGestureToast('Không nhận diện được tên / SMILES này (VD: benzene, phenol, CC(=O)O, C=CC=C).');
        }
    }

    /* ------------------------------------------------------------------------
     * 14. TABS CHO MODAL BẢNG & TRANG TRÍ VỞ (BẢNG / THẺ GHI CHÚ / BANNER / BĂNG CHE)
     * ------------------------------------------------------------------------ */
    function switchDecorModalTab(tab) {
        ['table', 'sticky', 'banner', 'tape'].forEach(t => {
            document.getElementById('decorTabBtn_' + t)?.classList?.toggle('active', t === tab);
            document.getElementById('decorPanel_' + t)?.classList?.toggle('hidden', t !== tab);
        });
    }

    // Export globals
    Object.assign(window, {
        balanceChemEquation,
        dropBalancedEquationToPaper,
        analyzeChemFormula,
        scanActivePageMolecules,
        renderStudyTapesOnContext,
        addStudyTapeToPage,
        toggleAllStudyTapes,
        clearPageStudyTapes,
        insertStickyCalloutToPaper,
        insertStudyBannerToPaper,
        removeWhiteBgFromSelectedImage,
        toggleStudyTimerWidget,
        setStudyTimerMinutes,
        toggleStudyTimerRun,
        resetStudyTimer,
        toggleVirtualRuler,
        rotateVirtualRuler,
        startVirtualRulerDrag,
        drawLineAlongVirtualRuler,
        openBookmarksModal,
        closeBookmarksModal,
        saveCurrentPageBookmark,
        removePageBookmark,
        jumpToBookmarkedPage,
        openFlashcardsModal,
        closeFlashcardsModal,
        addNewFlashcard,
        flipCurrentFlashcard,
        stepFlashcard,
        toggleMasteredFlashcard,
        deleteCurrentFlashcard,
        openChemAssistantModal,
        closeChemAssistantModal,
        switchChemAssistantTab,
        runEquationBalancerUI,
        runFormulaAnalyzerUI,
        dropLastFormulaAnalysisToPaper,
        renderPageMoleculeScanResults,
        dropScannedMoleculeLabel,
        setChemColorFilter,
        dropChemColorCardToPaper,
        renderAlphaRulePanel,
        dropAlphaDiagramToPaper,
        runSmilesInsertUI,
        switchDecorModalTab
    });
})();


/* ============================================================================
 * CHEMNOTE PRO POWER SUITE (v15.20.0)
 * - Toolbar Zoom Box (GoodNotes magnified writing)
 * - Built-in Laser Pointer customizable fade duration (1s / 2.5s / 5s / 10s / Hold)
 * - Region Screenshot / Crop Capture Tool (Copy transparent PNG / Save white PNG)
 * - Double-Tap / Double-Click Auto Clean Up Structure (120° / BOND_LENGTH)
 * - Smart Right-Click Context Menu on Atoms / Bonds / Canvas
 * - Ghost Ring Preview (ChemDraw-style hover snap & fusion indicator)
 * - Auto-Subscript Chemistry Text Formatter + Formula/M/k Labeler + Templates + PDF
 * - Interactive Lewis Structure & VSEPR 3D Molecular Geometry Studio + Stamp to Page
 * ============================================================================ */
(function initChemNoteProPowerSuite() {
    'use strict';

    window.chemLaserFadeMs = 2500;

    const ATOM_WEIGHTS = {
        H: 1.008, C: 12.011, N: 14.007, O: 15.999, F: 18.998, P: 30.974,
        S: 32.06, Cl: 35.45, Br: 79.904, I: 126.904, Na: 22.99, K: 39.098,
        Mg: 24.305, Ca: 40.078, Al: 26.982, Fe: 55.845, Cu: 63.546, Zn: 65.38,
        Si: 28.085, B: 10.81, Li: 6.94, Ag: 107.868, Ba: 137.327, Xe: 131.293
    };
    const DEFAULT_VALENCE = { C: 4, N: 3, O: 2, S: 2, P: 3, F: 1, Cl: 1, Br: 1, I: 1, B: 3, Si: 4, H: 1 };
    const SUB_MAP = { '0': '₀', '1': '₁', '2': '₂', '3': '₃', '4': '₄', '5': '₅', '6': '₆', '7': '₇', '8': '₈', '9': '₉' };
    const SUP_MAP = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹', '+': '⁺', '-': '⁻' };

    function toSub(str) { return String(str).replace(/[0-9]/g, ch => SUB_MAP[ch] || ch); }
    function toSup(str) { return String(str).replace(/[0-9+-]/g, ch => SUP_MAP[ch] || ch); }
    function notify(msg) { if (typeof showGestureToast === 'function') showGestureToast(msg); }

    function getCanvasLocalWorld(clientX, clientY) {
        if (typeof screenToWorld !== 'function') return null;
        const w = screenToWorld(clientX, clientY);
        const nb = typeof getActiveNotebook === 'function' ? getActiveNotebook() : null;
        const actIdx = nb ? (nb.activePageIndex || 0) : 0;
        const box = typeof getPageLayoutBox === 'function'
            ? getPageLayoutBox(actIdx)
            : { x: 0, y: (typeof getPageYOffset === 'function' ? getPageYOffset(actIdx) : 0) };
        return { x: w.x - (box.x || 0), y: w.y - (box.y || 0) };
    }

    function addTextItemToPage(x, y, text, opts = {}) {
        const doc = typeof getDocState === 'function' ? getDocState() : null;
        if (!doc) return;
        if (!Array.isArray(doc.textBoxes)) doc.textBoxes = [];
        const id = typeof genId === 'function' ? genId('txt') : ('txt_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6));
        doc.textBoxes.push({
            id, x, y,
            text: String(text || ''),
            color: opts.color || (typeof penColor !== 'undefined' ? penColor : '#0f172a'),
            fontSize: opts.fontSize || 15,
            bold: !!opts.bold,
            italic: !!opts.italic
        });
    }

    function formatChemFormulaText(raw) {
        if (!raw) return '';
        let s = String(raw);
        s = s.replace(/<=>|<->/g, ' ⇌ ').replace(/->/g, ' → ').replace(/<-/g, ' ← ');
        s = s.replace(/\^([0-9]*[+-])/g, (_, chg) => toSup(chg));
        s = s.replace(/([A-Za-z\)])([2-9]?[+-])(?=\s|$|[,;.)])/g, (_, prev, chg) => prev + toSup(chg));
        s = s.replace(/([A-Za-z\)])([0-9]+)/g, (_, prev, num) => prev + toSub(num));
        return s.replace(/\s{2,}/g, ' ').trim();
    }

    // -------------------------------------------------------------------------
    // 1. INTEGRATED LASER FADE-TIME POPOVER (ATTACHED TO BUILT-IN #sp-laser)
    // -------------------------------------------------------------------------
    function hideLaserFadePopover() {
        const p = document.getElementById('cnLaserFadePopover');
        if (p) p.remove();
    }

    function showLaserFadePopover(anchorEl) {
        hideLaserFadePopover();
        const pop = document.createElement('div');
        pop.id = 'cnLaserFadePopover';
        const rect = anchorEl ? anchorEl.getBoundingClientRect() : { left: 260, bottom: 64 };
        pop.style.left = Math.min(window.innerWidth - 310, Math.max(8, rect.left - 80)) + 'px';
        pop.style.top = (rect.bottom + 8) + 'px';

        const lbl = document.createElement('span');
        lbl.textContent = '⏱ Tự tan:';
        lbl.style.cssText = 'font-size:11px;font-weight:800;color:#fda4af;margin-right:3px;white-space:nowrap;';
        pop.appendChild(lbl);

        const opts = [
            { ms: 1000, txt: '1s' },
            { ms: 2500, txt: '2.5s' },
            { ms: 5000, txt: '5s' },
            { ms: 10000, txt: '10s' },
            { ms: 0, txt: 'Giữ nét' }
        ];
        opts.forEach(o => {
            const b = document.createElement('button');
            b.type = 'button';
            b.className = 'cn-laser-pill' + (window.chemLaserFadeMs === o.ms ? ' active' : '');
            b.textContent = o.txt;
            b.onclick = (e) => {
                e.stopPropagation();
                window.chemLaserFadeMs = o.ms;
                pop.querySelectorAll('.cn-laser-pill').forEach(x => x.classList.remove('active'));
                b.classList.add('active');
                notify(o.ms > 0 ? `🔴 Bút Laser: tự biến mất sau ${o.txt}` : '🔴 Bút Laser: Giữ nét cho tới khi đổi bút');
                setTimeout(hideLaserFadePopover, 260);
            };
            pop.appendChild(b);
        });
        document.body.appendChild(pop);
    }

    function handleLaserToolWithFade(ev) {
        const wasLaser = window.unifiedTool === 'pen_laser';
        if (typeof selectPillPenMode === 'function') selectPillPenMode('laser', ev);
        const btn = document.getElementById('sp-laser');
        if (wasLaser) {
            if (document.getElementById('cnLaserFadePopover')) hideLaserFadePopover();
            else showLaserFadePopover(btn);
        } else {
            showLaserFadePopover(btn);
        }
    }

    // -------------------------------------------------------------------------
    // 2. REGION SCREENSHOT / CROP CAPTURE TOOL (TOOLBAR BUTTON 📸)
    // -------------------------------------------------------------------------
    function cancelRegionCapture() {
        document.getElementById('cnRegionOverlay')?.remove();
        document.getElementById('cnRegionBox')?.remove();
        document.getElementById('cnRegionActionBar')?.remove();
        document.getElementById('nt-item-region_capture')?.classList.remove('active');
    }

    function captureWorldRectToPNG(rectWorld, transparentBg, downloadOnly) {
        const nb = typeof getActiveNotebook === 'function' ? getActiveNotebook() : null;
        const pg = nb && nb.pages ? nb.pages[nb.activePageIndex || 0] : null;
        const doc = typeof getDocState === 'function' ? getDocState() : null;
        if (!doc || rectWorld.w < 8 || rectWorld.h < 8) return;

        const scale = 3;
        const off = document.createElement('canvas');
        off.width = Math.min(3600, Math.max(24, Math.round(rectWorld.w * scale)));
        off.height = Math.min(3600, Math.max(24, Math.round(rectWorld.h * scale)));
        const octx = off.getContext('2d');
        octx.scale(scale, scale);
        octx.translate(-rectWorld.x, -rectWorld.y);

        if (!transparentBg) {
            if (pg && typeof drawPaperBackground === 'function') drawPaperBackground(octx, pg);
            else { octx.fillStyle = '#ffffff'; octx.fillRect(rectWorld.x, rectWorld.y, rectWorld.w, rectWorld.h); }
        }
        const cfg = pg && typeof getPagePaperConfig === 'function' ? getPagePaperConfig(pg) : { isDark: false };
        if (typeof drawPageContent === 'function') {
            drawPageContent(octx, doc, !transparentBg && !!cfg.isDark);
        } else {
            (doc.inkStrokes || []).forEach(st => { if (typeof drawSmoothInkStroke === 'function') drawSmoothInkStroke(octx, st, false); });
            if (typeof drawChemDocument === 'function') drawChemDocument(octx, doc);
        }

        off.toBlob(async (blob) => {
            if (!blob) { notify('Không thể tạo ảnh vùng chụp!'); return; }
            if (!downloadOnly) {
                try {
                    if (navigator.clipboard && typeof ClipboardItem !== 'undefined') {
                        await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
                        notify('📋 Đã copy ảnh vùng chụp (nét 3×)! Bấm Ctrl+V để dán vào Word / Slide / Zalo.');
                        return;
                    }
                } catch (_) {}
            }
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `ChemNote_Capture_${Date.now()}.png`;
            document.body.appendChild(a);
            a.click();
            setTimeout(() => { a.remove(); URL.revokeObjectURL(url); }, 1500);
            notify('💾 Đã lưu ảnh PNG vùng chụp về máy!');
        }, 'image/png');
    }

    function startRegionCaptureMode() {
        cancelRegionCapture();
        document.getElementById('nt-item-region_capture')?.classList.add('active');
        const overlay = document.createElement('div');
        overlay.id = 'cnRegionOverlay';
        const box = document.createElement('div');
        box.id = 'cnRegionBox';
        box.style.display = 'none';
        document.body.appendChild(overlay);
        document.body.appendChild(box);
        notify('📸 Kéo chọn khung vùng muốn chụp trên trang vở (Esc để hủy)');

        let dragging = false, sx = 0, sy = 0, ex = 0, ey = 0;
        const updateBox = () => {
            const x = Math.min(sx, ex), y = Math.min(sy, ey);
            const w = Math.abs(ex - sx), h = Math.abs(ey - sy);
            box.style.display = 'block';
            box.style.left = x + 'px';
            box.style.top = y + 'px';
            box.style.width = w + 'px';
            box.style.height = h + 'px';
        };
        overlay.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            document.getElementById('cnRegionActionBar')?.remove();
            dragging = true;
            sx = ex = e.clientX;
            sy = ey = e.clientY;
            updateBox();
        });
        overlay.addEventListener('pointermove', (e) => {
            if (!dragging) return;
            ex = e.clientX; ey = e.clientY;
            updateBox();
        });
        overlay.addEventListener('pointerup', () => {
            if (!dragging) return;
            dragging = false;
            const x1 = Math.min(sx, ex), y1 = Math.min(sy, ey);
            const x2 = Math.max(sx, ex), y2 = Math.max(sy, ey);
            if ((x2 - x1) < 12 || (y2 - y1) < 12) { cancelRegionCapture(); return; }

            const p1 = getCanvasLocalWorld(x1, y1);
            const p2 = getCanvasLocalWorld(x2, y2);
            if (!p1 || !p2) { cancelRegionCapture(); return; }
            const rectW = {
                x: Math.min(p1.x, p2.x),
                y: Math.min(p1.y, p2.y),
                w: Math.abs(p2.x - p1.x),
                h: Math.abs(p2.y - p1.y)
            };

            const bar = document.createElement('div');
            bar.id = 'cnRegionActionBar';
            bar.style.left = Math.min(window.innerWidth - 320, Math.max(10, x1)) + 'px';
            bar.style.top = Math.min(window.innerHeight - 58, y2 + 10) + 'px';
            bar.innerHTML = `
                <button type="button" id="cnCapCopyTrans" class="cn-ctx-chip" style="padding:6px 10px;background:#10b981;color:#020617;border-color:#34d399;">📋 Copy PNG (Trong suốt)</button>
                <button type="button" id="cnCapSaveWhite" class="cn-ctx-chip" style="padding:6px 10px;background:#0284c7;color:#fff;">💾 Lưu PNG (Có nền)</button>
                <button type="button" id="cnCapCancel" class="cn-ctx-chip" style="padding:6px 9px;background:rgba(244,63,94,0.28);color:#fda4af;">✕</button>
            `;
            document.body.appendChild(bar);
            document.getElementById('cnCapCopyTrans').onclick = () => { captureWorldRectToPNG(rectW, true, false); cancelRegionCapture(); };
            document.getElementById('cnCapSaveWhite').onclick = () => { captureWorldRectToPNG(rectW, false, true); cancelRegionCapture(); };
            document.getElementById('cnCapCancel').onclick = cancelRegionCapture;
        });
    }

    // -------------------------------------------------------------------------
    // 3. GOODNOTES ZOOM BOX (DIRECTLY INTEGRATED INTO MAIN TOOLBAR 🔍)
    // -------------------------------------------------------------------------
    const zoomBoxState = { open: false, wx: 90, wy: 140, ww: 270, wh: 82, drawing: false, stroke: null };

    function redrawZoomBoxCanvas() {
        if (!zoomBoxState.open) return;
        const zc = document.getElementById('cnZoomBoxCanvas');
        if (!zc) return;
        const rect = zc.getBoundingClientRect();
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        const w = Math.max(300, Math.round(rect.width));
        const h = Math.max(150, Math.round(rect.height));
        if (zc.width !== Math.round(w * dpr) || zc.height !== Math.round(h * dpr)) {
            zc.width = Math.round(w * dpr);
            zc.height = Math.round(h * dpr);
        }
        const zctx = zc.getContext('2d');
        zctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        zctx.fillStyle = '#ffffff';
        zctx.fillRect(0, 0, w, h);
        zctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
        zctx.lineWidth = 1;
        for (let gy = 36; gy < h; gy += 36) { zctx.beginPath(); zctx.moveTo(0, gy); zctx.lineTo(w, gy); zctx.stroke(); }
        zctx.fillStyle = 'rgba(14, 165, 233, 0.10)';
        zctx.fillRect(w * 0.80, 0, w * 0.20, h);
        zctx.strokeStyle = 'rgba(14, 165, 233, 0.45)';
        zctx.setLineDash([5, 4]);
        zctx.beginPath(); zctx.moveTo(w * 0.80, 0); zctx.lineTo(w * 0.80, h); zctx.stroke();
        zctx.setLineDash([]);

        const scale = Math.min(w / zoomBoxState.ww, h / zoomBoxState.wh);
        const doc = typeof getDocState === 'function' ? getDocState() : null;
        if (doc && typeof drawSmoothInkStroke === 'function') {
            zctx.save();
            zctx.scale(scale, scale);
            zctx.translate(-zoomBoxState.wx, -zoomBoxState.wy);
            (doc.inkStrokes || []).forEach(st => drawSmoothInkStroke(zctx, st, false));
            if (zoomBoxState.stroke) drawSmoothInkStroke(zctx, zoomBoxState.stroke, false);
            zctx.restore();
        }
    }

    function openZoomBox() {
        zoomBoxState.open = true;
        document.getElementById('nt-item-zoom_box')?.classList.add('active');
        let dock = document.getElementById('cnZoomBoxDock');
        if (!dock) {
            dock = document.createElement('div');
            dock.id = 'cnZoomBoxDock';
            dock.innerHTML = `
                <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px;flex-wrap:wrap;">
                    <div style="font-size:12px;font-weight:900;color:#38bdf8;">🔍 Kính Lúp Viết Chữ Nhỏ (Tự trượt sang phải)</div>
                    <div style="display:flex;align-items:center;gap:5px;">
                        <button type="button" id="cnZbLeft" class="cn-ctx-chip" style="padding:4px 9px;">◀ Lùi</button>
                        <button type="button" id="cnZbRight" class="cn-ctx-chip" style="padding:4px 9px;">Tiến ▶</button>
                        <button type="button" id="cnZbNewLine" class="cn-ctx-chip" style="padding:4px 9px;background:#0284c7;color:#fff;">↵ Xuống dòng</button>
                        <button type="button" id="cnZbClose" class="cn-ctx-chip" style="padding:4px 9px;background:rgba(244,63,94,0.28);color:#fda4af;">✕</button>
                    </div>
                </div>
                <canvas id="cnZoomBoxCanvas"></canvas>
            `;
            document.body.appendChild(dock);
            const moveBox = (dx, dy) => {
                const maxW = (typeof A4_WIDTH === 'number' ? A4_WIDTH : 794) - zoomBoxState.ww - 20;
                const maxH = (typeof A4_HEIGHT === 'number' ? A4_HEIGHT : 1123) - zoomBoxState.wh - 20;
                zoomBoxState.wx = Math.max(20, Math.min(maxW, zoomBoxState.wx + dx));
                zoomBoxState.wy = Math.max(20, Math.min(maxH, zoomBoxState.wy + dy));
                redrawZoomBoxCanvas();
                if (typeof renderAll === 'function') renderAll();
            };
            document.getElementById('cnZbLeft').onclick = () => moveBox(-140, 0);
            document.getElementById('cnZbRight').onclick = () => moveBox(140, 0);
            document.getElementById('cnZbNewLine').onclick = () => { zoomBoxState.wx = 60; moveBox(0, 56); };
            document.getElementById('cnZbClose').onclick = closeZoomBox;

            const zc = document.getElementById('cnZoomBoxCanvas');
            const toPagePt = (ev) => {
                const rect = zc.getBoundingClientRect();
                const scale = Math.min(rect.width / zoomBoxState.ww, rect.height / zoomBoxState.wh);
                return {
                    x: zoomBoxState.wx + (ev.clientX - rect.left) / scale,
                    y: zoomBoxState.wy + (ev.clientY - rect.top) / scale,
                    p: (typeof ev.pressure === 'number' && ev.pressure > 0 && ev.pressure < 1) ? ev.pressure : 0.45,
                    t: performance.now()
                };
            };
            zc.addEventListener('pointerdown', (ev) => {
                ev.preventDefault();
                zc.setPointerCapture(ev.pointerId);
                zoomBoxState.drawing = true;
                const pt = toPagePt(ev);
                zoomBoxState.stroke = {
                    id: typeof genId === 'function' ? genId('ink') : ('ink_' + Date.now()),
                    mode: 'ballpoint', penStyle: 'ballpoint',
                    color: typeof penColor !== 'undefined' ? penColor : '#0f172a',
                    width: typeof strokeWidth === 'number' ? strokeWidth : 2.4,
                    opacity: 1, points: [{ x: pt.x, y: pt.y, p: pt.p, t: 0 }], _startTs: pt.t
                };
                redrawZoomBoxCanvas();
            });
            zc.addEventListener('pointermove', (ev) => {
                if (!zoomBoxState.drawing || !zoomBoxState.stroke) return;
                const pt = toPagePt(ev);
                const pts = zoomBoxState.stroke.points;
                const prev = pts[pts.length - 1];
                const fx = prev.x + (pt.x - prev.x) * 0.40;
                const fy = prev.y + (pt.y - prev.y) * 0.40;
                if (Math.hypot(fx - prev.x, fy - prev.y) >= 1.2) {
                    pts.push({ x: fx, y: fy, p: pt.p, t: Math.max(0.5, pt.t - zoomBoxState.stroke._startTs) });
                    redrawZoomBoxCanvas();
                }
            });
            const finishZoomStroke = () => {
                if (!zoomBoxState.drawing || !zoomBoxState.stroke) return;
                zoomBoxState.drawing = false;
                const st = zoomBoxState.stroke;
                zoomBoxState.stroke = null;
                delete st._startTs;
                const doc = typeof getDocState === 'function' ? getDocState() : null;
                if (doc && st.points.length >= 1) {
                    if (typeof saveHistorySnapshot === 'function') saveHistorySnapshot();
                    if (!Array.isArray(doc.inkStrokes)) doc.inkStrokes = [];
                    doc.inkStrokes.push(st);
                    if (typeof persistLibrary === 'function') persistLibrary();
                    if (typeof renderAll === 'function') renderAll();
                    const lastX = st.points[st.points.length - 1].x;
                    if (lastX >= zoomBoxState.wx + zoomBoxState.ww * 0.78) {
                        const maxW = (typeof A4_WIDTH === 'number' ? A4_WIDTH : 794) - zoomBoxState.ww - 20;
                        if (zoomBoxState.wx + 165 > maxW) {
                            zoomBoxState.wx = 60;
                            zoomBoxState.wy = Math.min((typeof A4_HEIGHT === 'number' ? A4_HEIGHT : 1123) - 110, zoomBoxState.wy + 56);
                        } else {
                            zoomBoxState.wx += 165;
                        }
                        if (typeof renderAll === 'function') renderAll();
                    }
                }
                redrawZoomBoxCanvas();
            };
            zc.addEventListener('pointerup', finishZoomStroke);
            zc.addEventListener('pointercancel', finishZoomStroke);
        }
        dock.classList.remove('hidden');
        redrawZoomBoxCanvas();
        if (typeof renderAll === 'function') renderAll();
    }

    function closeZoomBox() {
        zoomBoxState.open = false;
        document.getElementById('nt-item-zoom_box')?.classList.remove('active');
        document.getElementById('cnZoomBoxDock')?.classList.add('hidden');
        if (typeof renderAll === 'function') renderAll();
    }

    function toggleZoomBoxFromToolbar() {
        if (zoomBoxState.open) closeZoomBox();
        else openZoomBox();
    }

    // -------------------------------------------------------------------------
    // 4. DOUBLE-TAP / DOUBLE-CLICK AUTO CLEAN UP STRUCTURE
    // -------------------------------------------------------------------------
    function cleanUpChemStructure() {
        const doc = typeof getDocState === 'function' ? getDocState() : null;
        if (!doc || !Array.isArray(doc.atoms) || doc.atoms.length < 2 || !Array.isArray(doc.bonds) || !doc.bonds.length) return false;
        if (typeof saveHistorySnapshot === 'function') saveHistorySnapshot();
        const L = (typeof BOND_LENGTH === 'number' && BOND_LENGTH > 0) ? BOND_LENGTH : 44;
        const atomMap = new Map(doc.atoms.map(a => [a.id, a]));
        const adj = new Map();
        doc.atoms.forEach(a => adj.set(a.id, []));
        doc.bonds.forEach(b => {
            if (adj.has(b.a1) && adj.has(b.a2)) {
                adj.get(b.a1).push(b.a2);
                adj.get(b.a2).push(b.a1);
            }
        });
        const visited = new Set();
        const stepAng = Math.PI / 6;
        for (const startAtom of doc.atoms) {
            if (visited.has(startAtom.id)) continue;
            const queue = [startAtom.id];
            visited.add(startAtom.id);
            while (queue.length) {
                const curId = queue.shift();
                const cur = atomMap.get(curId);
                for (const nxtId of (adj.get(curId) || [])) {
                    if (visited.has(nxtId)) continue;
                    visited.add(nxtId);
                    const nxt = atomMap.get(nxtId);
                    const rawAng = Math.atan2(nxt.y - cur.y, nxt.x - cur.x);
                    const snappedAng = Math.round(rawAng / stepAng) * stepAng;
                    nxt.x = Number((cur.x + L * Math.cos(snappedAng)).toFixed(2));
                    nxt.y = Number((cur.y + L * Math.sin(snappedAng)).toFixed(2));
                    queue.push(nxtId);
                }
            }
        }
        if (typeof enforceAllValenceAndHydrogens === 'function') enforceAllValenceAndHydrogens(doc);
        if (typeof persistLibrary === 'function') persistLibrary();
        if (typeof renderAll === 'function') renderAll();
        notify('✨ Đã tự động căn chỉnh đẹp công thức (góc chuẩn 120°/30°)!');
        return true;
    }

    // -------------------------------------------------------------------------
    // 5. LEWIS STRUCTURE & VSEPR 3D MOLECULAR GEOMETRY STUDIO
    // -------------------------------------------------------------------------
    const VSEPR_GEOMETRIES = {
        'AX2E0': { name: 'Đường thẳng (Linear)', hyb: 'sp', angle: '180°', polar: 'Không phân cực (nếu đối xứng)', bonds: [{ dx: -1, dy: 0, st: 'plain' }, { dx: 1, dy: 0, st: 'plain' }], lp: [] },
        'AX3E0': { name: 'Tam giác phẳng (Trigonal Planar)', hyb: 'sp²', angle: '120°', polar: 'Không phân cực (nếu đối xứng)', bonds: [{ dx: 0, dy: -1, st: 'plain' }, { dx: -0.87, dy: 0.5, st: 'plain' }, { dx: 0.87, dy: 0.5, st: 'plain' }], lp: [] },
        'AX2E1': { name: 'Góc / Chữ V (Bent)', hyb: 'sp²', angle: '~119°', polar: 'Phân cực', bonds: [{ dx: -0.85, dy: 0.52, st: 'plain' }, { dx: 0.85, dy: 0.52, st: 'plain' }], lp: [{ dx: 0, dy: -0.95 }] },
        'AX4E0': { name: 'Tứ diện đều (Tetrahedral)', hyb: 'sp³', angle: '109.5°', polar: 'Không phân cực (nếu đối xứng)', bonds: [{ dx: 0, dy: -1, st: 'plain' }, { dx: -0.9, dy: 0.42, st: 'plain' }, { dx: 0.78, dy: 0.62, st: 'wedge' }, { dx: 0.56, dy: 0.16, st: 'dash' }], lp: [] },
        'AX3E1': { name: 'Tháp tam giác (Trigonal Pyramidal)', hyb: 'sp³', angle: '~107°', polar: 'Phân cực', bonds: [{ dx: -0.88, dy: 0.46, st: 'plain' }, { dx: 0.82, dy: 0.55, st: 'wedge' }, { dx: 0.48, dy: 0.15, st: 'dash' }], lp: [{ dx: 0, dy: -0.95 }] },
        'AX2E2': { name: 'Góc / Chữ V (Bent)', hyb: 'sp³', angle: '104.5°', polar: 'Phân cực mạnh', bonds: [{ dx: -0.80, dy: 0.60, st: 'plain' }, { dx: 0.80, dy: 0.60, st: 'wedge' }], lp: [{ dx: -0.45, dy: -0.88 }, { dx: 0.45, dy: -0.88 }] },
        'AX5E0': { name: 'Lưỡng tháp tam giác (Trigonal Bipyramidal)', hyb: 'sp³d', angle: '90° & 120°', polar: 'Không phân cực (nếu đối xứng)', bonds: [{ dx: 0, dy: -1, st: 'plain' }, { dx: 0, dy: 1, st: 'plain' }, { dx: -0.95, dy: 0, st: 'plain' }, { dx: 0.82, dy: 0.30, st: 'wedge' }, { dx: 0.72, dy: -0.26, st: 'dash' }], lp: [] },
        'AX4E1': { name: 'Bập bênh (Seesaw)', hyb: 'sp³d', angle: '<90° & <120°', polar: 'Phân cực', bonds: [{ dx: 0, dy: -0.96, st: 'plain' }, { dx: 0, dy: 0.96, st: 'plain' }, { dx: 0.86, dy: 0.34, st: 'wedge' }, { dx: 0.74, dy: -0.28, st: 'dash' }], lp: [{ dx: -0.92, dy: 0 }] },
        'AX3E2': { name: 'Hình chữ T (T-Shaped)', hyb: 'sp³d', angle: '~87.5°', polar: 'Phân cực', bonds: [{ dx: 0, dy: -0.98, st: 'plain' }, { dx: 0, dy: 0.98, st: 'plain' }, { dx: 0.95, dy: 0, st: 'plain' }], lp: [{ dx: -0.82, dy: -0.45 }, { dx: -0.82, dy: 0.45 }] },
        'AX2E3': { name: 'Đường thẳng (Linear)', hyb: 'sp³d', angle: '180°', polar: 'Không phân cực', bonds: [{ dx: 0, dy: -1, st: 'plain' }, { dx: 0, dy: 1, st: 'plain' }], lp: [{ dx: -0.92, dy: 0 }, { dx: 0.75, dy: 0.38 }, { dx: 0.75, dy: -0.38 }] },
        'AX6E0': { name: 'Bát diện đều (Octahedral)', hyb: 'sp³d²', angle: '90°', polar: 'Không phân cực (nếu đối xứng)', bonds: [{ dx: 0, dy: -1, st: 'plain' }, { dx: 0, dy: 1, st: 'plain' }, { dx: -0.84, dy: 0.34, st: 'wedge' }, { dx: 0.84, dy: 0.34, st: 'wedge' }, { dx: -0.76, dy: -0.30, st: 'dash' }, { dx: 0.76, dy: -0.30, st: 'dash' }], lp: [] },
        'AX5E1': { name: 'Tháp vuông (Square Pyramidal)', hyb: 'sp³d²', angle: '~84.8°', polar: 'Phân cực', bonds: [{ dx: 0, dy: -1, st: 'plain' }, { dx: -0.84, dy: 0.25, st: 'wedge' }, { dx: 0.84, dy: 0.25, st: 'wedge' }, { dx: -0.76, dy: -0.25, st: 'dash' }, { dx: 0.76, dy: -0.25, st: 'dash' }], lp: [{ dx: 0, dy: 0.95 }] },
        'AX4E2': { name: 'Vuông phẳng (Square Planar)', hyb: 'sp³d²', angle: '90°', polar: 'Không phân cực', bonds: [{ dx: -0.84, dy: 0.32, st: 'wedge' }, { dx: 0.84, dy: 0.32, st: 'wedge' }, { dx: -0.76, dy: -0.32, st: 'dash' }, { dx: 0.76, dy: -0.32, st: 'dash' }], lp: [{ dx: 0, dy: -0.95 }, { dx: 0, dy: 0.95 }] }
    };

    const LEWIS_PRESETS = {
        H2O: { label: 'H₂O', center: 'O', ligands: ['H', 'H'], orders: [1, 1], ax: 'AX2E2', charge: '', ligLP: [0, 0] },
        NH3: { label: 'NH₃', center: 'N', ligands: ['H', 'H', 'H'], orders: [1, 1, 1], ax: 'AX3E1', charge: '', ligLP: [0, 0, 0] },
        CH4: { label: 'CH₄', center: 'C', ligands: ['H', 'H', 'H', 'H'], orders: [1, 1, 1, 1], ax: 'AX4E0', charge: '', ligLP: [0, 0, 0, 0] },
        CO2: { label: 'CO₂', center: 'C', ligands: ['O', 'O'], orders: [2, 2], ax: 'AX2E0', charge: '', ligLP: [2, 2] },
        SO2: { label: 'SO₂', center: 'S', ligands: ['O', 'O'], orders: [2, 2], ax: 'AX2E1', charge: '', ligLP: [2, 2] },
        SO3: { label: 'SO₃', center: 'S', ligands: ['O', 'O', 'O'], orders: [2, 2, 2], ax: 'AX3E0', charge: '', ligLP: [2, 2, 2] },
        BF3: { label: 'BF₃', center: 'B', ligands: ['F', 'F', 'F'], orders: [1, 1, 1], ax: 'AX3E0', charge: '', ligLP: [3, 3, 3] },
        HCHO: { label: 'HCHO', center: 'C', ligands: ['O', 'H', 'H'], orders: [2, 1, 1], ax: 'AX3E0', charge: '', ligLP: [2, 0, 0] },
        HCN: { label: 'HCN', center: 'C', ligands: ['H', 'N'], orders: [1, 3], ax: 'AX2E0', charge: '', ligLP: [0, 1] },
        NH4: { label: 'NH₄⁺', center: 'N', ligands: ['H', 'H', 'H', 'H'], orders: [1, 1, 1, 1], ax: 'AX4E0', charge: '+', ligLP: [0, 0, 0, 0] },
        H3O: { label: 'H₃O⁺', center: 'O', ligands: ['H', 'H', 'H'], orders: [1, 1, 1], ax: 'AX3E1', charge: '+', ligLP: [0, 0, 0] },
        NO3: { label: 'NO₃⁻', center: 'N', ligands: ['O', 'O', 'O'], orders: [2, 1, 1], ax: 'AX3E0', charge: '−', ligLP: [2, 3, 3] },
        CO3: { label: 'CO₃²⁻', center: 'C', ligands: ['O', 'O', 'O'], orders: [2, 1, 1], ax: 'AX3E0', charge: '2−', ligLP: [2, 3, 3] },
        SO4: { label: 'SO₄²⁻', center: 'S', ligands: ['O', 'O', 'O', 'O'], orders: [2, 2, 1, 1], ax: 'AX4E0', charge: '2−', ligLP: [2, 2, 3, 3] },
        PCL5: { label: 'PCl₅', center: 'P', ligands: ['Cl', 'Cl', 'Cl', 'Cl', 'Cl'], orders: [1, 1, 1, 1, 1], ax: 'AX5E0', charge: '', ligLP: [3, 3, 3, 3, 3] },
        SF4: { label: 'SF₄', center: 'S', ligands: ['F', 'F', 'F', 'F'], orders: [1, 1, 1, 1], ax: 'AX4E1', charge: '', ligLP: [3, 3, 3, 3] },
        CLF3: { label: 'ClF₃', center: 'Cl', ligands: ['F', 'F', 'F'], orders: [1, 1, 1], ax: 'AX3E2', charge: '', ligLP: [3, 3, 3] },
        XEF2: { label: 'XeF₂', center: 'Xe', ligands: ['F', 'F'], orders: [1, 1], ax: 'AX2E3', charge: '', ligLP: [3, 3] },
        SF6: { label: 'SF₆', center: 'S', ligands: ['F', 'F', 'F', 'F', 'F', 'F'], orders: [1, 1, 1, 1, 1, 1], ax: 'AX6E0', charge: '', ligLP: [3, 3, 3, 3, 3, 3] },
        BRF5: { label: 'BrF₅', center: 'Br', ligands: ['F', 'F', 'F', 'F', 'F'], orders: [1, 1, 1, 1, 1], ax: 'AX5E1', charge: '', ligLP: [3, 3, 3, 3, 3] },
        XEF4: { label: 'XeF₄', center: 'Xe', ligands: ['F', 'F', 'F', 'F'], orders: [1, 1, 1, 1], ax: 'AX4E2', charge: '', ligLP: [3, 3, 3, 3] }
    };

    function resolveLewisVseprSpec(input) {
        const clean = String(input || '').trim().replace(/\s+/g, '').replace(/[₀-₉]/g, c => '0123456789'['₀₁₂₃₄₅₆₇₈₉'.indexOf(c)]);
        const key = clean.replace(/[+\-^²³⁺⁻]/g, '').toUpperCase();
        if (LEWIS_PRESETS[key]) return LEWIS_PRESETS[key];
        // Parse custom AXmEn like AX4E1 or AX3E2
        const mAx = /^AX([2-6])E([0-3])$/i.exec(key);
        if (mAx) {
            const ax = `AX${mAx[1]}E${mAx[2]}`;
            const m = Number(mAx[1]);
            return { label: ax, center: 'A', ligands: Array(m).fill('X'), orders: Array(m).fill(1), ax, charge: '', ligLP: Array(m).fill(0) };
        }
        return LEWIS_PRESETS.H2O;
    }

    function drawLewisAndVseprCanvas(canvas, spec) {
        const ctx = canvas.getContext('2d');
        const W = canvas.width, H = canvas.height;
        const geo = VSEPR_GEOMETRIES[spec.ax] || VSEPR_GEOMETRIES.AX4E0;

        ctx.fillStyle = '#091124';
        ctx.fillRect(0, 0, W, H);
        // Subtle divider
        ctx.strokeStyle = 'rgba(148,163,184,0.22)';
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(W * 0.48, 16); ctx.lineTo(W * 0.48, H - 16); ctx.stroke();

        // Headers
        ctx.font = '800 13px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#38bdf8';
        ctx.fillText('CÔNG THỨC LEWIS (e⁻ TỰ DO & LIÊN KẾT)', W * 0.24, 24);
        ctx.fillStyle = '#34d399';
        ctx.fillText(`HÌNH HỌC KHÔNG GIAN VSEPR (${spec.ax})`, W * 0.74, 24);

        const drawBondLines = (x1, y1, x2, y2, order, stereo, col) => {
            const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1;
            const ux = dx / len, uy = dy / len, nx = -uy, ny = ux;
            const sx = x1 + ux * 16, sy = y1 + uy * 16;
            const ex = x2 - ux * 16, ey = y2 - uy * 16;
            ctx.strokeStyle = col; ctx.fillStyle = col;
            if (stereo === 'wedge') {
                ctx.beginPath();
                ctx.moveTo(sx, sy);
                ctx.lineTo(ex + nx * 6, ey + ny * 6);
                ctx.lineTo(ex - nx * 6, ey - ny * 6);
                ctx.closePath();
                ctx.fill();
            } else if (stereo === 'dash') {
                ctx.lineWidth = 2;
                for (let k = 1; k <= 6; k++) {
                    const u = k / 7;
                    const mx = sx + (ex - sx) * u, my = sy + (ey - sy) * u;
                    const hw = 1.5 + u * 4.5;
                    ctx.beginPath();
                    ctx.moveTo(mx - nx * hw, my - ny * hw);
                    ctx.lineTo(mx + nx * hw, my + ny * hw);
                    ctx.stroke();
                }
            } else if (order === 2) {
                ctx.lineWidth = 2.4;
                for (const s of [-3.2, 3.2]) {
                    ctx.beginPath(); ctx.moveTo(sx + nx * s, sy + ny * s); ctx.lineTo(ex + nx * s, ey + ny * s); ctx.stroke();
                }
            } else if (order === 3) {
                ctx.lineWidth = 2.1;
                for (const s of [-5, 0, 5]) {
                    ctx.beginPath(); ctx.moveTo(sx + nx * s, sy + ny * s); ctx.lineTo(ex + nx * s, ey + ny * s); ctx.stroke();
                }
            } else {
                ctx.lineWidth = 2.6;
                ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(ex, ey); ctx.stroke();
            }
        };

        const drawLoneDots = (ax, ay, dirX, dirY, dist = 20) => {
            const len = Math.hypot(dirX, dirY) || 1;
            const ux = dirX / len, uy = dirY / len, nx = -uy, ny = ux;
            const bx = ax + ux * dist, by = ay + uy * dist;
            ctx.fillStyle = '#fb7185';
            for (const s of [-4, 4]) {
                ctx.beginPath(); ctx.arc(bx + nx * s, by + ny * s, 2.8, 0, Math.PI * 2); ctx.fill();
            }
        };

        const drawAtomLabel = (x, y, txt, col = '#ffffff') => {
            ctx.fillStyle = col;
            ctx.font = '900 18px Inter, sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(txt, x, y);
        };

        // --- LEFT: LEWIS STRUCTURE ---
        const lcx = W * 0.24, lcy = H * 0.54, lRad = 72;
        const m = spec.ligands.length;
        for (let i = 0; i < m; i++) {
            const ang = (i * 2 * Math.PI) / m - Math.PI / 2;
            const lx = lcx + Math.cos(ang) * lRad, ly = lcy + Math.sin(ang) * lRad;
            drawBondLines(lcx, lcy, lx, ly, spec.orders[i] || 1, 'plain', '#e2e8f0');
            drawAtomLabel(lx, ly, spec.ligands[i], '#bae6fd');
            const lpCnt = (spec.ligLP && spec.ligLP[i]) || 0;
            for (let p = 0; p < lpCnt; p++) {
                const pAng = ang + (p - (lpCnt - 1) / 2) * 0.95;
                drawLoneDots(lx, ly, Math.cos(pAng), Math.sin(pAng), 18);
            }
        }
        drawAtomLabel(lcx, lcy, spec.center, '#fde047');
        // Central lone pairs on Lewis side
        const lpCount = geo.lp.length;
        for (let p = 0; p < lpCount; p++) {
            const ang = -Math.PI / 2 + (p - (lpCount - 1) / 2) * 0.7 + (m % 2 === 0 ? Math.PI / 2 : 0);
            drawLoneDots(lcx, lcy, Math.cos(ang), Math.sin(ang), 20);
        }
        if (spec.charge) {
            ctx.strokeStyle = 'rgba(250,204,21,0.55)'; ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(lcx - 95, lcy - 82); ctx.lineTo(lcx - 105, lcy - 82); ctx.lineTo(lcx - 105, lcy + 82); ctx.lineTo(lcx - 95, lcy + 82);
            ctx.moveTo(lcx + 95, lcy - 82); ctx.lineTo(lcx + 105, lcy - 82); ctx.lineTo(lcx + 105, lcy + 82); ctx.lineTo(lcx + 95, lcy + 82);
            ctx.stroke();
            ctx.fillStyle = '#fde047'; ctx.font = '900 15px Inter, sans-serif';
            ctx.fillText(spec.charge, lcx + 115, lcy - 76);
        }

        // --- RIGHT: VSEPR 3D SPATIAL GEOMETRY ---
        const vcx = W * 0.74, vcy = H * 0.54, vRad = 78;
        // Draw 3D Lone Pair Orbital Lobes
        geo.lp.forEach(lp => {
            const ang = Math.atan2(lp.dy, lp.dx);
            ctx.save();
            ctx.translate(vcx, vcy);
            ctx.rotate(ang);
            ctx.fillStyle = 'rgba(251, 113, 133, 0.22)';
            ctx.strokeStyle = 'rgba(251, 113, 133, 0.75)';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(10, 0);
            ctx.bezierCurveTo(22, -20, 56, -22, 58, 0);
            ctx.bezierCurveTo(56, 22, 22, 20, 10, 0);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#fb7185';
            ctx.beginPath(); ctx.arc(41, -4.5, 2.8, 0, Math.PI * 2); ctx.arc(41, 4.5, 2.8, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
        });
        // Draw 3D Bonds (plain / wedge / dash)
        geo.bonds.forEach((b, i) => {
            const bx = vcx + b.dx * vRad, by = vcy + b.dy * vRad;
            drawBondLines(vcx, vcy, bx, by, spec.orders[i] || 1, b.st, '#e2e8f0');
            drawAtomLabel(bx, by, spec.ligands[i] || 'X', '#a7f3d0');
        });
        drawAtomLabel(vcx, vcy, spec.center, '#fde047');
        ctx.fillStyle = '#94a3b8'; ctx.font = '700 12px Inter, sans-serif';
        ctx.fillText(`Lai hóa: ${geo.hyb} • Góc: ${geo.angle}`, vcx, H - 18);
    }

    function stampLewisVseprToPage(spec) {
        const doc = typeof getDocState === 'function' ? getDocState() : null;
        if (!doc) return;
        const geo = VSEPR_GEOMETRIES[spec.ax] || VSEPR_GEOMETRIES.AX4E0;
        if (typeof saveHistorySnapshot === 'function') saveHistorySnapshot();
        if (!Array.isArray(doc.atoms)) doc.atoms = [];
        if (!Array.isArray(doc.bonds)) doc.bonds = [];
        if (!Array.isArray(doc.chemSymbols)) doc.chemSymbols = [];

        const cx = 360, cy = 260, R = (typeof BOND_LENGTH === 'number' && BOND_LENGTH > 0) ? BOND_LENGTH * 1.15 : 50;
        const cAtom = { id: typeof genId === 'function' ? genId('a') : ('a_c_' + Date.now()), x: cx, y: cy, label: spec.center, color: '#0f172a' };
        doc.atoms.push(cAtom);

        geo.bonds.forEach((b, i) => {
            const la = {
                id: typeof genId === 'function' ? genId('a') : ('a_l_' + i + '_' + Date.now()),
                x: Number((cx + b.dx * R).toFixed(2)),
                y: Number((cy + b.dy * R).toFixed(2)),
                label: spec.ligands[i] || 'X',
                color: '#0f172a'
            };
            doc.atoms.push(la);
            doc.bonds.push({
                id: typeof genId === 'function' ? genId('b') : ('b_v_' + i + '_' + Date.now()),
                a1: cAtom.id, a2: la.id,
                order: spec.orders[i] || 1,
                stereo: b.st === 'wedge' ? 'wedge' : (b.st === 'dash' ? 'dash' : null),
                color: '#0f172a'
            });
        });

        // Stamp lone pair dots as vector ink dots right next to central atom
        if (!Array.isArray(doc.inkStrokes)) doc.inkStrokes = [];
        geo.lp.forEach((lp, idx) => {
            const len = Math.hypot(lp.dx, lp.dy) || 1;
            const ux = lp.dx / len, uy = lp.dy / len, nx = -uy, ny = ux;
            const bx = cx + ux * 20, by = cy + uy * 20;
            for (const s of [-4, 4]) {
                doc.inkStrokes.push({
                    id: 'lp_' + idx + '_' + s + '_' + Date.now(),
                    mode: 'ballpoint', penStyle: 'ballpoint', color: '#e11d48', width: 4.5, opacity: 1,
                    points: [{ x: bx + nx * s, y: by + ny * s }, { x: bx + nx * s + 0.1, y: by + ny * s + 0.1 }]
                });
            }
        });

        addTextItemToPage(cx - 115, cy + R + 24, `${spec.label} (${spec.ax}) · ${geo.name}`, { fontSize: 13, bold: true, color: '#0369a1' });
        addTextItemToPage(cx - 115, cy + R + 42, `Lai hóa: ${geo.hyb} · Góc: ${geo.angle} · ${geo.polar}`, { fontSize: 12, color: '#334155' });
        if (typeof persistLibrary === 'function') persistLibrary();
        if (typeof renderAll === 'function') renderAll();
        notify(`⚛️ Đã chèn sơ đồ Lewis & VSEPR 3D của ${spec.label} ra trang vở!`);
    }

    function openLewisVseprModal(initialFormula = 'H2O') {
        let modal = document.getElementById('cnLewisVseprModal');
        let currentSpec = resolveLewisVseprSpec(initialFormula);
        if (!modal) {
            modal = document.createElement('div');
            modal.id = 'cnLewisVseprModal';
            modal.className = 'fixed inset-0 bg-black/80 z-[965] flex items-center justify-center p-3 sm:p-4';
            modal.style.backdropFilter = 'blur(8px)';
            modal.onclick = () => modal.classList.add('hidden');
            modal.innerHTML = `
                <div onclick="event.stopPropagation()" class="help-modal-card w-full max-w-3xl max-h-[92vh] flex flex-col overflow-hidden">
                    <div class="flex items-center justify-between px-4 py-3 border-b border-black/15">
                        <div>
                            <div class="font-extrabold text-sm" style="color:var(--text-main);">⚛️ Công Thức Lewis &amp; Hình Học Không Gian VSEPR 3D</div>
                            <div class="text-[11px]" style="color:var(--text-muted);">Hiển thị cặp e⁻ tự do, lai hóa, góc liên kết, nét đậm/đứt không gian &amp; chèn thẳng ra vở</div>
                        </div>
                        <button onclick="document.getElementById('cnLewisVseprModal').classList.add('hidden')" class="w-8 h-8 rounded-lg text-sm font-bold" style="background:rgba(148,163,184,0.16);color:var(--text-main);">✕</button>
                    </div>
                    <div class="flex-1 overflow-y-auto p-4 space-y-3 text-xs">
                        <div class="flex gap-2">
                            <input id="cnLvInput" type="text" value="H2O" placeholder="Nhập công thức (VD: H2O, NH3, SF4, XeF4, ClF3, SO4^2-, AX4E1...)" class="flex-1 h-9 px-3 rounded-xl bg-slate-950/90 border border-sky-400/40 text-white text-xs font-bold outline-none" />
                            <button type="button" id="cnLvRenderBtn" class="px-4 h-9 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-black text-xs">Phân tích</button>
                            <button type="button" id="cnLvStampBtn" class="px-4 h-9 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs">📌 Chèn ra vở</button>
                        </div>
                        <div id="cnLvPresets" class="flex flex-wrap gap-1.5"></div>
                        <canvas id="cnLvCanvas" width="700" height="270" class="w-full rounded-2xl border border-sky-400/30"></canvas>
                        <div id="cnLvInfoBox" class="p-3 rounded-xl bg-slate-900/75 border border-white/10 text-slate-200 leading-relaxed"></div>
                    </div>
                </div>
            `;
            document.body.appendChild(modal);

            const presetWrap = document.getElementById('cnLvPresets');
            Object.entries(LEWIS_PRESETS).forEach(([k, sp]) => {
                const b = document.createElement('button');
                b.type = 'button';
                b.className = 'cn-ctx-chip';
                b.style.padding = '4px 8px';
                b.textContent = sp.label;
                b.onclick = () => {
                    document.getElementById('cnLvInput').value = k;
                    updateLvView(k);
                };
                presetWrap.appendChild(b);
            });

            const updateLvView = (raw) => {
                currentSpec = resolveLewisVseprSpec(raw);
                const geo = VSEPR_GEOMETRIES[currentSpec.ax] || VSEPR_GEOMETRIES.AX4E0;
                drawLewisAndVseprCanvas(document.getElementById('cnLvCanvas'), currentSpec);
                document.getElementById('cnLvInfoBox').innerHTML = `
                    <div class="flex flex-wrap items-center gap-2 mb-1">
                        <span class="px-2 py-0.5 rounded bg-sky-500/20 text-sky-300 font-black">${currentSpec.label}</span>
                        <span class="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-black">${currentSpec.ax}</span>
                        <span class="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 font-black">Lai hóa: ${geo.hyb}</span>
                        <span class="px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 font-black">Góc: ${geo.angle}</span>
                    </div>
                    <div><b>Hình học không gian:</b> ${geo.name} • <b>Tính phân cực:</b> ${geo.polar} • <b>Số cặp e⁻ tự do ở tâm:</b> ${geo.lp.length}</div>
                `;
            };
            modal._updateLvView = updateLvView;
            document.getElementById('cnLvRenderBtn').onclick = () => updateLvView(document.getElementById('cnLvInput').value);
            document.getElementById('cnLvInput').addEventListener('keydown', (e) => { if (e.key === 'Enter') updateLvView(e.target.value); });
            document.getElementById('cnLvStampBtn').onclick = () => {
                stampLewisVseprToPage(currentSpec);
                modal.classList.add('hidden');
            };
        }
        modal.classList.remove('hidden');
        if (modal._updateLvView) modal._updateLvView(initialFormula);
    }

    // -------------------------------------------------------------------------
    // 6. GHOST RING PREVIEW + FORMULA LABELER + TEMPLATES + PDF + CONTEXT MENU
    // -------------------------------------------------------------------------
    let ghostHoverPos = null;

    function computeGhostRingPreview(cx, cy, type) {
        const doc = typeof getDocState === 'function' ? getDocState() : null;
        if (!doc || typeof getRingConfig !== 'function') return null;
        if (typeof POLYCYCLIC_RING_TYPES !== 'undefined' && POLYCYCLIC_RING_TYPES.has(type)) return null;
        const R = (typeof BOND_LENGTH === 'number' && BOND_LENGTH > 0) ? BOND_LENGTH : 44;
        const cfg = getRingConfig(type);
        const n = cfg.n || 6;
        const rad = R / (2 * Math.sin(Math.PI / n));

        const hitAtom = typeof findNearestAtom === 'function' ? findNearestAtom(cx, cy, 18) : null;
        let hitBond = (!hitAtom && typeof findNearestBond === 'function') ? findNearestBond(cx, cy, 18) : null;
        let forcedDir = null;

        if (!hitAtom && !hitBond && Array.isArray(doc.bonds) && doc.bonds.length > 0) {
            let best = null;
            const maxTap = Math.max(rad * 1.12, 46);
            for (let bi = 0; bi < doc.bonds.length; bi++) {
                const b = doc.bonds[bi];
                const a1 = doc.atoms.find(a => a.id === b.a1), a2 = doc.atoms.find(a => a.id === b.a2);
                if (!a1 || !a2) continue;
                const dx = a2.x - a1.x, dy = a2.y - a1.y, bLen = Math.hypot(dx, dy);
                if (bLen < R * 0.55 || bLen > R * 1.65) continue;
                const mx = (a1.x + a2.x) * 0.5, my = (a1.y + a2.y) * 0.5;
                const apothem = bLen / (2 * Math.tan(Math.PI / n)), rPoly = bLen / (2 * Math.sin(Math.PI / n));
                const nx = -dy / bLen, ny = dx / bLen;
                const adj = doc.bonds
                    .filter(ob => ob.id !== b.id && (ob.a1 === a1.id || ob.a2 === a1.id || ob.a1 === a2.id || ob.a2 === a2.id))
                    .map(ob => doc.atoms.find(a => a.id === ((ob.a1 === a1.id || ob.a1 === a2.id) ? ob.a2 : ob.a1))).filter(Boolean);
                for (const side of [1, -1]) {
                    const snx = nx * side, sny = ny * side;
                    const candCx = mx + snx * apothem, candCy = my + sny * apothem;
                    const td = Math.hypot(cx - candCx, cy - candCy);
                    if (td > maxTap) continue;
                    if (doc.atoms.some(a => a.id !== a1.id && a.id !== a2.id && Math.hypot(a.x - candCx, a.y - candCy) < rPoly * 0.62)) continue;
                    let pen = 0;
                    if (adj.length) {
                        const ax = adj.reduce((s, a) => s + a.x, 0) / adj.length, ay = adj.reduce((s, a) => s + a.y, 0) / adj.length;
                        if ((ax - mx) * snx + (ay - my) * sny > 6) pen = 1000;
                    }
                    const sc = td + pen;
                    if (!best || sc < best.sc) best = { bond: b, nx: snx, ny: sny, sc };
                }
            }
            if (best && best.sc < maxTap) { hitBond = best.bond; forcedDir = { nx: best.nx, ny: best.ny }; }
        }

        if (hitBond) {
            const a1 = doc.atoms.find(a => a.id === hitBond.a1), a2 = doc.atoms.find(a => a.id === hitBond.a2);
            if (a1 && a2) {
                const mx = (a1.x + a2.x) * 0.5, my = (a1.y + a2.y) * 0.5;
                const dx = a2.x - a1.x, dy = a2.y - a1.y, edgeLen = Math.hypot(dx, dy) || R;
                const apothem = edgeLen / (2 * Math.tan(Math.PI / n)), rPoly = edgeLen / (2 * Math.sin(Math.PI / n));
                let nx = forcedDir ? forcedDir.nx : (-dy / edgeLen), ny = forcedDir ? forcedDir.ny : (dx / edgeLen);
                if (!forcedDir) {
                    const adj = doc.bonds
                        .filter(b => b.id !== hitBond.id && (b.a1 === a1.id || b.a2 === a1.id || b.a1 === a2.id || b.a2 === a2.id))
                        .map(b => doc.atoms.find(a => a.id === ((b.a1 === a1.id || b.a1 === a2.id) ? b.a2 : b.a1))).filter(Boolean);
                    if (adj.length) {
                        const ax = adj.reduce((s, a) => s + a.x, 0) / adj.length, ay = adj.reduce((s, a) => s + a.y, 0) / adj.length;
                        if ((ax - mx) * nx + (ay - my) * ny > 0) { nx = -nx; ny = -ny; }
                    } else if ((cx - mx) * nx + (cy - my) * ny < 0) { nx = -nx; ny = -ny; }
                }
                const rCx = mx + nx * apothem, rCy = my + ny * apothem;
                const ang1 = Math.atan2(a1.y - rCy, a1.x - rCx), ang2 = Math.atan2(a2.y - rCy, a2.x - rCx);
                let step = ang2 - ang1;
                while (step <= -Math.PI) step += 2 * Math.PI;
                while (step > Math.PI) step -= 2 * Math.PI;
                const dT = (step >= 0 ? 1 : -1) * (2 * Math.PI / n);
                const verts = [{ x: a1.x, y: a1.y }, { x: a2.x, y: a2.y }];
                for (let k = 2; k < n; k++) {
                    const ang = ang1 + k * dT;
                    verts.push({ x: rCx + rPoly * Math.cos(ang), y: rCy + rPoly * Math.sin(ang) });
                }
                return { verts, cx: rCx, cy: rCy, fused: true, label: '⬡ Ghép chung cạnh' };
            }
        }
        const verts = [];
        for (let i = 0; i < n; i++) {
            const ang = -Math.PI / 2 + (i * 2 * Math.PI) / n;
            verts.push({ x: cx + rad * Math.cos(ang), y: cy + rad * Math.sin(ang) });
        }
        return { verts, cx, cy, fused: false, label: '' };
    }

    function stampMolecularFormulaLabels() {
        const doc = typeof getDocState === 'function' ? getDocState() : null;
        if (!doc || !Array.isArray(doc.atoms) || !doc.atoms.length) { notify('Chưa có phân tử nào trên trang để phân tích!'); return; }
        if (typeof saveHistorySnapshot === 'function') saveHistorySnapshot();
        const atomMap = new Map(doc.atoms.map(a => [a.id, a]));
        const adj = new Map(), bondOrderSum = new Map();
        doc.atoms.forEach(a => { adj.set(a.id, []); bondOrderSum.set(a.id, 0); });
        (doc.bonds || []).forEach(b => {
            const ord = Number(b.order) || 1;
            if (adj.has(b.a1) && adj.has(b.a2)) {
                adj.get(b.a1).push(b.a2); adj.get(b.a2).push(b.a1);
                bondOrderSum.set(b.a1, bondOrderSum.get(b.a1) + ord);
                bondOrderSum.set(b.a2, bondOrderSum.get(b.a2) + ord);
            }
        });
        const visited = new Set();
        let stamped = 0;
        for (const root of doc.atoms) {
            if (visited.has(root.id)) continue;
            const comp = [], q = [root.id]; visited.add(root.id);
            while (q.length) {
                const id = q.shift(); comp.push(atomMap.get(id));
                for (const nb of (adj.get(id) || [])) if (!visited.has(nb)) { visited.add(nb); q.push(nb); }
            }
            if (comp.length < 2) continue;
            const counts = {}, addEl = (el, cnt) => { counts[el] = (counts[el] || 0) + cnt; };
            let minX = Infinity, maxX = -Infinity, maxY = -Infinity;
            const grpExp = { OH: { O: 1, H: 1 }, COOH: { C: 1, O: 2, H: 1 }, CHO: { C: 1, O: 1, H: 1 }, NH2: { N: 1, H: 2 }, NO2: { N: 1, O: 2 }, OMe: { C: 1, O: 1, H: 3 }, CH3: { C: 1, H: 3 }, CN: { C: 1, N: 1 }, Ph: { C: 6, H: 5 } };
            for (const a of comp) {
                if (a.x < minX) minX = a.x; if (a.x > maxX) maxX = a.x; if (a.y > maxY) maxY = a.y;
                const rawLbl = String(a.label || 'C').replace(/[₀-₉⁰-⁹⁺⁻+-]/g, '').trim() || 'C';
                if (grpExp[rawLbl]) Object.entries(grpExp[rawLbl]).forEach(([el, c]) => addEl(el, c));
                else {
                    const el = ATOM_WEIGHTS[rawLbl] ? rawLbl : 'C';
                    addEl(el, 1);
                    const implH = Math.max(0, (DEFAULT_VALENCE[el] || 0) - (bondOrderSum.get(a.id) || 0));
                    if (implH > 0) addEl('H', implH);
                }
            }
            const keys = Object.keys(counts).filter(k => counts[k] > 0);
            const ordered = [];
            if (counts.C) ordered.push('C'); if (counts.H) ordered.push('H');
            keys.filter(k => k !== 'C' && k !== 'H').sort().forEach(k => ordered.push(k));
            const formula = ordered.map(el => el + (counts[el] > 1 ? toSub(counts[el]) : '')).join('');
            let mass = 0; ordered.forEach(el => { mass += (ATOM_WEIGHTS[el] || 12) * counts[el]; });
            const C = counts.C || 0, H = counts.H || 0, N = counts.N || 0, X = (counts.F || 0) + (counts.Cl || 0) + (counts.Br || 0) + (counts.I || 0);
            const kVal = C > 0 ? Math.max(0, (2 * C + 2 + N - H - X) / 2) : 0;
            addTextItemToPage(Math.max(24, (minX + maxX) * 0.5 - 80), maxY + 26, `${formula} · M = ${mass.toFixed(1)} · k = ${Number.isInteger(kVal) ? kVal : kVal.toFixed(1)}`, { fontSize: 13, bold: true, color: '#0369a1' });
            stamped++;
        }
        if (stamped > 0) {
            if (typeof persistLibrary === 'function') persistLibrary();
            if (typeof renderAll === 'function') renderAll();
            notify(`🏷️ Đã dán nhãn Công thức · M · k cho ${stamped} phân tử!`);
        }
    }

    function exportNotebookToPDF() {
        const nb = typeof getActiveNotebook === 'function' ? getActiveNotebook() : null;
        if (!nb || !Array.isArray(nb.pages) || !nb.pages.length) return;
        const imgs = [], scale = 2;
        nb.pages.forEach(pg => {
            const cfg = typeof getPagePaperConfig === 'function' ? getPagePaperConfig(pg) : { width: 794, height: 1123, isDark: false };
            const pw = cfg.width || 794, ph = cfg.height || 1123;
            const c = document.createElement('canvas');
            c.width = Math.round(pw * scale); c.height = Math.round(ph * scale);
            const g = c.getContext('2d'); g.scale(scale, scale);
            if (typeof drawPaperBackground === 'function') drawPaperBackground(g, pg);
            else { g.fillStyle = '#ffffff'; g.fillRect(0, 0, pw, ph); }
            const doc = pg.content || {};
            if (typeof drawPageContent === 'function') drawPageContent(g, doc, !!cfg.isDark);
            imgs.push(c.toDataURL('image/png'));
        });
        const win = window.open('', '_blank');
        if (!win) { notify('Hãy cho phép Pop-up để mở cửa sổ in PDF!'); return; }
        win.document.write(`<!DOCTYPE html><html><head><title>${(nb.title || 'ChemNote').replace(/</g, '&lt;')} — PDF</title>
            <style>@page{size:A4;margin:0}body{margin:0;background:#111}img{display:block;width:210mm;height:auto;page-break-after:always;margin:0 auto;background:#fff}img:last-child{page-break-after:auto}</style>
            </head><body>${imgs.map(src => `<img src="${src}">`).join('')}<script>window.onload=function(){setTimeout(function(){window.print();},350);};<\/script></body></html>`);
        win.document.close();
    }

    function insertChemTemplate(kind) {
        const doc = typeof getDocState === 'function' ? getDocState() : null;
        if (!doc) return;
        if (typeof saveHistorySnapshot === 'function') saveHistorySnapshot();
        if (!Array.isArray(doc.rxnArrows)) doc.rxnArrows = [];
        if (!Array.isArray(doc.inkStrokes)) doc.inkStrokes = [];
        const baseY = 170;
        const addBox = (x, y, w, h, col = '#0284c7') => {
            doc.inkStrokes.push({
                id: 'tpl_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
                mode: 'ballpoint', penStyle: 'ballpoint', color: col, width: 2.0, opacity: 1,
                snappedShape: { type: 'rect' },
                points: [{ x, y }, { x: x + w, y }, { x: x + w, y: y + h }, { x, y: y + h }, { x, y }]
            });
        };
        if (kind === 'chain') {
            ['Chất A', 'Chất B', 'Chất C', 'Sản phẩm D'].forEach((lbl, i) => {
                const bx = 55 + i * 180;
                addBox(bx, baseY, 110, 52, '#0284c7');
                addTextItemToPage(bx + 18, baseY + 18, lbl, { fontSize: 14, bold: true, color: '#0f172a' });
                if (i < 3) doc.rxnArrows.push({ id: 'rxn_' + Date.now() + i, x1: bx + 116, y1: baseY + 26, x2: bx + 174, y2: baseY + 26, type: 'normal', topText: `(${i + 1}) t°, xt`, botText: '', color: '#0f172a' });
            });
        } else if (kind === 'ion_table') {
            const cols = ['Chất / Ion', 'Thuốc thử', 'Hiện tượng', 'PTHH minh họa'], colW = [130, 145, 195, 220], totalW = 690;
            for (let r = 0; r <= 4; r++) {
                doc.inkStrokes.push({ id: 'ih_' + r + '_' + Date.now(), mode: 'ballpoint', penStyle: 'ballpoint', color: r <= 1 ? '#0284c7' : '#64748b', width: r <= 1 ? 2.2 : 1.4, opacity: 1, snappedShape: { type: 'line' }, points: [{ x: 50, y: baseY + r * 42 }, { x: 50 + totalW, y: baseY + r * 42 }] });
            }
            let cx = 50;
            for (let ci = 0; ci <= 4; ci++) {
                doc.inkStrokes.push({ id: 'iv_' + ci + '_' + Date.now(), mode: 'ballpoint', penStyle: 'ballpoint', color: '#64748b', width: 1.4, opacity: 1, snappedShape: { type: 'line' }, points: [{ x: cx, y: baseY }, { x: cx, y: baseY + 168 }] });
                if (ci < 4) { addTextItemToPage(cx + 10, baseY + 13, cols[ci], { fontSize: 13, bold: true, color: '#0369a1' }); cx += colW[ci]; }
            }
        } else if (kind === 'mechanism') {
            ['Bước 1: Hoạt hóa / Tấn công nucleophin', 'Bước 2: Trạng thái trung gian', 'Bước 3: Tách nhóm xuất → Sản phẩm chính'].forEach((st, idx) => {
                const sy = baseY + idx * 125;
                addBox(55, sy, 680, 96, idx === 2 ? '#059669' : '#0284c7');
                addTextItemToPage(68, sy + 10, st, { fontSize: 13, bold: true, color: idx === 2 ? '#047857' : '#0369a1' });
            });
        }
        if (typeof persistLibrary === 'function') persistLibrary();
        if (typeof renderAll === 'function') renderAll();
        notify('📐 Đã chèn mẫu khung Hóa học ra trang vở!');
    }

    function hideContextMenu() { document.getElementById('cnContextMenu')?.remove(); }

    function openSmartContextMenu(clientX, clientY) {
        hideContextMenu();
        const doc = typeof getDocState === 'function' ? getDocState() : null;
        const pt = getCanvasLocalWorld(clientX, clientY);
        if (!doc || !pt) return;
        const hitAtom = typeof findNearestAtom === 'function' ? findNearestAtom(pt.x, pt.y, 18) : null;
        const hitBond = (!hitAtom && typeof findNearestBond === 'function') ? findNearestBond(pt.x, pt.y, 14) : null;

        const menu = document.createElement('div');
        menu.id = 'cnContextMenu';
        menu.style.left = Math.min(window.innerWidth - 270, Math.max(8, clientX)) + 'px';
        menu.style.top = Math.min(window.innerHeight - 310, Math.max(8, clientY)) + 'px';

        const applyMutation = (fn) => {
            if (typeof saveHistorySnapshot === 'function') saveHistorySnapshot();
            fn();
            if (typeof enforceAllValenceAndHydrogens === 'function') enforceAllValenceAndHydrogens(doc);
            if (typeof persistLibrary === 'function') persistLibrary();
            if (typeof renderAll === 'function') renderAll();
            hideContextMenu();
        };

        if (hitAtom) {
            menu.innerHTML = `<div class="cn-ctx-title">⚛ Nguyên tử: ${hitAtom.label || 'C'}</div><div class="cn-ctx-grid" id="cnCtxAtomGrid"></div>`;
            const grid = menu.querySelector('#cnCtxAtomGrid');
            ['C', 'O', 'N', 'S', 'OH', 'COOH', 'NO2', 'NH2', 'Cl', 'Br', 'OMe', 'Ph'].forEach(lbl => {
                const b = document.createElement('button'); b.className = 'cn-ctx-chip'; b.textContent = lbl;
                b.onclick = () => applyMutation(() => { hitAtom.label = lbl; }); grid.appendChild(b);
            });
            const addRow = (txt, fn, d = false) => { const b = document.createElement('button'); b.className = 'cn-ctx-item' + (d ? ' danger' : ''); b.textContent = txt; b.onclick = fn; menu.appendChild(b); };
            addRow('➕ Gắn điện tích (+)', () => applyMutation(() => { hitAtom.charge = (hitAtom.charge || 0) + 1; }));
            addRow('➖ Gắn điện tích (−)', () => applyMutation(() => { hitAtom.charge = (hitAtom.charge || 0) - 1; }));
            addRow('⬡ Gắn vòng Benzen vào đỉnh', () => { hideContextMenu(); if (typeof stampRingAt === 'function') stampRingAt(hitAtom.x, hitAtom.y, 'benzene'); });
            addRow('🗑 Xóa nguyên tử này', () => applyMutation(() => { doc.atoms = doc.atoms.filter(a => a.id !== hitAtom.id); doc.bonds = doc.bonds.filter(b => b.a1 !== hitAtom.id && b.a2 !== hitAtom.id); }), true);
        } else if (hitBond) {
            menu.innerHTML = `<div class="cn-ctx-title">🔗 Liên kết (Bậc ${hitBond.order || 1})</div>`;
            const addRow = (txt, fn, d = false) => { const b = document.createElement('button'); b.className = 'cn-ctx-item' + (d ? ' danger' : ''); b.textContent = txt; b.onclick = fn; menu.appendChild(b); };
            addRow('— Liên kết Đơn (1)', () => applyMutation(() => { hitBond.order = 1; hitBond.stereo = null; }));
            addRow('═ Liên kết Đôi (2)', () => applyMutation(() => { hitBond.order = 2; hitBond.stereo = null; }));
            addRow('≡ Liên kết Ba (3)', () => applyMutation(() => { hitBond.order = 3; hitBond.stereo = null; }));
            addRow('▲ Nét lập thể Đậm (Wedge)', () => applyMutation(() => { hitBond.order = 1; hitBond.stereo = 'wedge'; }));
            addRow('▤ Nét lập thể Đứt (Dash)', () => applyMutation(() => { hitBond.order = 1; hitBond.stereo = 'dash'; }));
            addRow('⬡ Ghép vòng Benzen vào cạnh này', () => {
                const a1 = doc.atoms.find(a => a.id === hitBond.a1), a2 = doc.atoms.find(a => a.id === hitBond.a2);
                hideContextMenu();
                if (a1 && a2 && typeof stampRingAt === 'function') stampRingAt((a1.x + a2.x) * 0.5, (a1.y + a2.y) * 0.5, 'benzene');
            });
            addRow('🗑 Xóa liên kết này', () => applyMutation(() => { doc.bonds = doc.bonds.filter(b => b.id !== hitBond.id); }), true);
        } else {
            menu.innerHTML = `<div class="cn-ctx-title">⚡ Thao tác nhanh ChemNote Pro</div>`;
            const addRow = (txt, fn) => { const b = document.createElement('button'); b.className = 'cn-ctx-item'; b.textContent = txt; b.onclick = () => { hideContextMenu(); fn(); }; menu.appendChild(b); };
            addRow('⚛️ Công thức Lewis & VSEPR 3D', () => openLewisVseprModal());
            addRow('📸 Chụp vùng màn hình (Chọn khung)', startRegionCaptureMode);
            addRow('🏷️ Dán nhãn Công thức · M · k', stampMolecularFormulaLabels);
            addRow('📄 Xuất PDF cả quyển vở A4', exportNotebookToPDF);
        }
        document.body.appendChild(menu);
    }

    function openChemProToolsModal() {
        let modal = document.getElementById('cnProToolsModal');
        if (!modal) {
            modal = document.createElement('div');
            modal.id = 'cnProToolsModal';
            modal.className = 'fixed inset-0 bg-black/75 z-[960] flex items-center justify-center p-3 sm:p-4';
            modal.style.backdropFilter = 'blur(8px)';
            modal.onclick = () => modal.classList.add('hidden');
            modal.innerHTML = `
                <div onclick="event.stopPropagation()" class="help-modal-card w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden">
                    <div class="flex items-center justify-between px-4 py-3 border-b border-black/15">
                        <div>
                            <div class="font-extrabold text-sm" style="color:var(--text-main);">⚡ Bộ Tiện Ích Pro ChemNote (v15.20.0)</div>
                            <div class="text-[11px]" style="color:var(--text-muted);">Lewis/VSEPR 3D, Auto-Subscript, Dán nhãn CTPT·M·k, Mẫu Hóa &amp; Xuất PDF A4</div>
                        </div>
                        <button onclick="document.getElementById('cnProToolsModal').classList.add('hidden')" class="w-8 h-8 rounded-lg text-sm font-bold" style="background:rgba(148,163,184,0.16);color:var(--text-main);">✕</button>
                    </div>
                    <div class="flex-1 overflow-y-auto p-4 space-y-3 text-xs">
                        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            <button type="button" id="cnBtnOpenLV" class="p-3 rounded-xl border border-sky-400/40 bg-sky-500/15 hover:bg-sky-500/25 text-left transition">
                                <div class="font-extrabold text-sky-300">⚛️ Công Thức Lewis &amp; VSEPR 3D</div>
                                <div class="text-[11px] text-slate-300 mt-0.5">Xem cặp e⁻ tự do, lai hóa, góc liên kết &amp; chèn hình không gian ra vở.</div>
                            </button>
                            <button type="button" id="cnBtnFormulaTag" class="p-3 rounded-xl border border-indigo-400/35 bg-indigo-500/10 hover:bg-indigo-500/20 text-left transition">
                                <div class="font-extrabold text-indigo-300">🏷️ Dán Nhãn CTPT · M · Độ Bất Bão Hòa (k)</div>
                                <div class="text-[11px] text-slate-300 mt-0.5">Tự tính CₓHᵧO𝓏, M (g/mol), k và dán nhãn ngay dưới phân tử.</div>
                            </button>
                        </div>
                        <div class="p-3 rounded-xl border border-sky-400/30 bg-slate-900/60 space-y-2">
                            <div class="font-extrabold text-sky-300">⚗️ Gõ Phương Trình / Công Thức Tự Động Chỉ Số (Auto-Subscript)</div>
                            <div class="flex gap-2">
                                <input id="cnAutoSubInput" type="text" placeholder="VD: Fe2(SO4)3 + 6NaOH -> 2Fe(OH)3 + 3Na2SO4 hoặc Cr2O7^2-" class="flex-1 h-9 px-3 rounded-lg bg-slate-950/90 border border-white/15 text-white text-xs outline-none" />
                                <button type="button" id="cnAutoSubInsertBtn" class="px-3.5 h-9 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-black text-xs shrink-0">Chèn ra giấy</button>
                            </div>
                            <div id="cnAutoSubPreview" class="text-xs font-bold text-emerald-300 min-h-[18px]">Xem trước: H₂SO₄ + BaCl₂ → BaSO₄ + 2HCl</div>
                        </div>
                        <div class="p-3 rounded-xl border border-white/10 bg-slate-900/50 space-y-2">
                            <div class="font-extrabold text-amber-300">📐 Mẫu Khung Hóa Học 1-Chạm &amp; Xuất PDF A4</div>
                            <div class="flex flex-wrap gap-2">
                                <button type="button" id="cnTplChain" class="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-sky-600 text-white font-bold text-[11px]">🧪 Chuỗi A → B → C → D</button>
                                <button type="button" id="cnTplIon" class="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-sky-600 text-white font-bold text-[11px]">📊 Bảng Nhận Biết 4 Cột</button>
                                <button type="button" id="cnTplMech" class="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-sky-600 text-white font-bold text-[11px]">🧬 Khung Cơ Chế 3 Bước</button>
                                <button type="button" id="cnBtnPdfExport" class="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-[11px]">📄 Xuất PDF Nguyên Quyển Vở</button>
                            </div>
                        </div>
                        <div class="text-[11px] text-slate-400 px-1 space-y-0.5">
                            <div>💡 <b>Chạm 2 lần (Double-tap)</b> vào màn hình: tự động căn chỉnh đẹp công thức 120°!</div>
                            <div>💡 <b>Thanh Tools chính:</b> đã tích hợp sẵn nút <b>🔍 Kính lúp</b>, <b>📸 Chụp vùng</b> và <b>🔴 Laser chỉnh thời gian tự tan</b>.</div>
                        </div>
                    </div>
                </div>
            `;
            document.body.appendChild(modal);
            const closeAnd = (fn) => () => { modal.classList.add('hidden'); fn(); };
            document.getElementById('cnBtnOpenLV').onclick = closeAnd(() => openLewisVseprModal());
            document.getElementById('cnBtnFormulaTag').onclick = closeAnd(stampMolecularFormulaLabels);
            document.getElementById('cnTplChain').onclick = closeAnd(() => insertChemTemplate('chain'));
            document.getElementById('cnTplIon').onclick = closeAnd(() => insertChemTemplate('ion_table'));
            document.getElementById('cnTplMech').onclick = closeAnd(() => insertChemTemplate('mechanism'));
            document.getElementById('cnBtnPdfExport').onclick = closeAnd(exportNotebookToPDF);
            const subIn = document.getElementById('cnAutoSubInput');
            const subPrev = document.getElementById('cnAutoSubPreview');
            subIn.addEventListener('input', () => { subPrev.textContent = 'Xem trước: ' + (formatChemFormulaText(subIn.value) || '...'); });
            document.getElementById('cnAutoSubInsertBtn').onclick = () => {
                const formatted = formatChemFormulaText(subIn.value);
                if (!formatted) return;
                if (typeof saveHistorySnapshot === 'function') saveHistorySnapshot();
                addTextItemToPage(110, 180, formatted, { fontSize: 16, bold: true });
                if (typeof persistLibrary === 'function') persistLibrary();
                if (typeof renderAll === 'function') renderAll();
                modal.classList.add('hidden');
                notify('⚗️ Đã chèn công thức: ' + formatted);
            };
        }
        modal.classList.remove('hidden');
    }

    window.renderChemNoteProOverlays = function (targetCtx) {
        if (!targetCtx) return;
        if (window.unifiedTool === 'chem_ring' && ghostHoverPos && !(typeof isDrawing !== 'undefined' && isDrawing)) {
            const rType = typeof activeRingType !== 'undefined' ? activeRingType : 'benzene';
            const ghost = computeGhostRingPreview(ghostHoverPos.x, ghostHoverPos.y, rType);
            if (ghost && ghost.verts && ghost.verts.length >= 3) {
                targetCtx.save();
                targetCtx.strokeStyle = ghost.fused ? '#10b981' : '#38bdf8';
                targetCtx.fillStyle = ghost.fused ? 'rgba(16, 185, 129, 0.12)' : 'rgba(56, 189, 248, 0.09)';
                targetCtx.lineWidth = ghost.fused ? 2.4 : 1.8;
                targetCtx.setLineDash([6, 4]);
                targetCtx.beginPath();
                targetCtx.moveTo(ghost.verts[0].x, ghost.verts[0].y);
                for (let i = 1; i < ghost.verts.length; i++) targetCtx.lineTo(ghost.verts[i].x, ghost.verts[i].y);
                targetCtx.closePath();
                targetCtx.fill();
                targetCtx.stroke();
                targetCtx.setLineDash([]);
                if (ghost.fused && ghost.label) {
                    targetCtx.fillStyle = 'rgba(6, 78, 59, 0.92)';
                    targetCtx.fillRect(ghost.cx - 54, ghost.cy - 11, 108, 22);
                    targetCtx.fillStyle = '#a7f3d0';
                    targetCtx.font = '800 10.5px Inter, sans-serif';
                    targetCtx.textAlign = 'center';
                    targetCtx.textBaseline = 'middle';
                    targetCtx.fillText(ghost.label, ghost.cx, ghost.cy);
                }
                targetCtx.restore();
            }
        }
        if (zoomBoxState.open) {
            targetCtx.save();
            targetCtx.strokeStyle = '#0ea5e9';
            targetCtx.fillStyle = 'rgba(14, 165, 233, 0.08)';
            targetCtx.lineWidth = 2;
            targetCtx.setLineDash([6, 4]);
            targetCtx.fillRect(zoomBoxState.wx, zoomBoxState.wy, zoomBoxState.ww, zoomBoxState.wh);
            targetCtx.strokeRect(zoomBoxState.wx, zoomBoxState.wy, zoomBoxState.ww, zoomBoxState.wh);
            targetCtx.setLineDash([]);
            targetCtx.restore();
        }
    };

    function bindProEvents() {
        const cv = document.getElementById('chemCanvas');
        if (!cv) return;

        cv.addEventListener('contextmenu', (e) => {
            e.preventDefault();
            openSmartContextMenu(e.clientX, e.clientY);
        });

        // Double-click / Double-tap anywhere on canvas -> Auto Clean Up Structure (120°)!
        cv.addEventListener('dblclick', (e) => {
            if (window.unifiedTool === 'chem_text' || window.unifiedTool === 'pen_laser') return;
            const doc = typeof getDocState === 'function' ? getDocState() : null;
            if (doc && Array.isArray(doc.bonds) && doc.bonds.length > 0) {
                cleanUpChemStructure();
            }
        });
        let lastTapTs = 0, lastTapX = 0, lastTapY = 0;
        cv.addEventListener('touchend', (e) => {
            if (e.changedTouches.length !== 1 || window.unifiedTool === 'chem_text' || window.unifiedTool === 'pen_laser') return;
            const t = e.changedTouches[0];
            const now = Date.now();
            if ((now - lastTapTs) < 320 && Math.hypot(t.clientX - lastTapX, t.clientY - lastTapY) < 28) {
                lastTapTs = 0;
                const doc = typeof getDocState === 'function' ? getDocState() : null;
                if (doc && Array.isArray(doc.bonds) && doc.bonds.length > 0) cleanUpChemStructure();
            } else {
                lastTapTs = now; lastTapX = t.clientX; lastTapY = t.clientY;
            }
        }, { passive: true });

        cv.addEventListener('pointermove', (e) => {
            const pt = getCanvasLocalWorld(e.clientX, e.clientY);
            if (pt) {
                window.audienceTeacherPointer = { x: pt.x, y: pt.y, visible: true, pressed: (e.buttons || 0) > 0 };
                if (typeof syncAudienceAndRecordingFrames === 'function') syncAudienceAndRecordingFrames(false);
            }
            if (window.unifiedTool === 'chem_ring') {
                if (pt) { ghostHoverPos = pt; if (typeof renderAll === 'function') renderAll(); }
            } else if (ghostHoverPos) {
                ghostHoverPos = null;
            }
        }, true);

        cv.addEventListener('pointerleave', () => {
            if (window.audienceTeacherPointer) {
                window.audienceTeacherPointer.visible = false;
                if (typeof syncAudienceAndRecordingFrames === 'function') syncAudienceAndRecordingFrames(true);
            }
        });

        cv.addEventListener('pointerdown', (e) => {
            hideContextMenu(); hideLaserFadePopover();
            const pt = getCanvasLocalWorld(e.clientX, e.clientY);
            if (pt) {
                window.audienceTeacherPointer = { x: pt.x, y: pt.y, visible: true, pressed: true };
                if (typeof syncAudienceAndRecordingFrames === 'function') syncAudienceAndRecordingFrames(false);
            }
        }, true);
        window.addEventListener('click', (e) => {
            if (!e.target.closest || !e.target.closest('#cnContextMenu')) hideContextMenu();
            if (!e.target.closest || (!e.target.closest('#cnLaserFadePopover') && !e.target.closest('#sp-laser'))) hideLaserFadePopover();
        });
        window.addEventListener('keydown', (e) => {
            const tag = (e.target && e.target.tagName || '').toUpperCase();
            if (tag === 'INPUT' || tag === 'TEXTAREA') return;
            if (e.code === 'Escape') {
                hideContextMenu();
                hideLaserFadePopover();
                cancelRegionCapture();
                document.getElementById('cnProToolsModal')?.classList.add('hidden');
                document.getElementById('cnLewisVseprModal')?.classList.add('hidden');
            }
        });
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bindProEvents);
    else bindProEvents();

    window.handleLaserToolWithFade = handleLaserToolWithFade;
    window.toggleZoomBoxFromToolbar = toggleZoomBoxFromToolbar;
    window.startRegionCaptureMode = startRegionCaptureMode;
    window.openLewisVseprModal = openLewisVseprModal;
    window.openChemProToolsModal = openChemProToolsModal;
    window.cleanUpChemStructure = cleanUpChemStructure;
    window.stampMolecularFormulaLabels = stampMolecularFormulaLabels;
    window.exportNotebookToPDF = exportNotebookToPDF;
    window.insertChemTemplate = insertChemTemplate;
    window.formatChemFormulaText = formatChemFormulaText;
})();
