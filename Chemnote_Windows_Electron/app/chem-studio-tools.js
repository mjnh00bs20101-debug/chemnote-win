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
 * CHEMNOTE PRO POWER SUITE (v15.19.0) — ALL 10 CONVENIENCE FEATURES
 * 1. Smart Right-Click Context Menu on Atoms / Bonds / Canvas
 * 2. Ghost Ring Preview (ChemDraw-style hover snap & fusion indicator)
 * 3. 1-Click 3x Transparent PNG Clipboard Copy (Ctrl+Shift+C)
 * 4. Clean Up Structure (ChemDraw-style bond length & 120° angle normalizer)
 * 5. Zen Fullscreen Mode (Alt+Z) + Multi-Page A4 PDF Notebook Export
 * 6. GoodNotes-Style Magnified Zoom Box (with auto-advance!)
 * 7. Smart Auto-Subscript Chemistry Text Formatter
 * 8. Auto-Stamp Molecular Formula + Molar Mass (M) + Degree of Unsaturation (k)
 * 9. Presentation Laser Pointer (auto-fading glowing trail)
 * 10. 1-Click Chemistry Templates (Reaction Chain, Ion ID Table, Mechanism Box)
 * ============================================================================ */
(function initChemNoteProPowerSuite() {
    'use strict';

    const ATOM_WEIGHTS = {
        H: 1.008, C: 12.011, N: 14.007, O: 15.999, F: 18.998, P: 30.974,
        S: 32.06, Cl: 35.45, Br: 79.904, I: 126.904, Na: 22.99, K: 39.098,
        Mg: 24.305, Ca: 40.078, Al: 26.982, Fe: 55.845, Cu: 63.546, Zn: 65.38,
        Si: 28.085, B: 10.81, Li: 6.94, Ag: 107.868, Ba: 137.327
    };
    const DEFAULT_VALENCE = { C: 4, N: 3, O: 2, S: 2, P: 3, F: 1, Cl: 1, Br: 1, I: 1, B: 3, Si: 4, H: 1 };
    const SUB_MAP = { '0': '₀', '1': '₁', '2': '₂', '3': '₃', '4': '₄', '5': '₅', '6': '₆', '7': '₇', '8': '₈', '9': '₉' };
    const SUP_MAP = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹', '+': '⁺', '-': '⁻' };

    function toSub(str) {
        return String(str).replace(/[0-9]/g, ch => SUB_MAP[ch] || ch);
    }
    function toSup(str) {
        return String(str).replace(/[0-9+-]/g, ch => SUP_MAP[ch] || ch);
    }

    function notify(msg) {
        if (typeof showGestureToast === 'function') showGestureToast(msg);
    }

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
            id,
            x,
            y,
            text: String(text || ''),
            color: opts.color || (typeof penColor !== 'undefined' ? penColor : '#0f172a'),
            fontSize: opts.fontSize || 15,
            bold: !!opts.bold,
            italic: !!opts.italic
        });
    }

    // -------------------------------------------------------------------------
    // FEATURE 7: SMART AUTO-SUBSCRIPT CHEMISTRY FORMATTER
    // -------------------------------------------------------------------------
    function formatChemFormulaText(raw) {
        if (!raw) return '';
        let s = String(raw);
        s = s.replace(/<=>|<->/g, ' ⇌ ').replace(/->/g, ' → ').replace(/<-/g, ' ← ');
        // Explicit caret superscripts: Cr2O7^2- , Fe^3+ , SO4^2-
        s = s.replace(/\^([0-9]*[+-])/g, (_, chg) => toSup(chg));
        // Inline ion charges at end of token: Fe3+, Cu2+, OH-, Cl-, NH4+
        s = s.replace(/([A-Za-z\)])([2-9]?[+-])(?=\s|$|[,;.)])/g, (_, prev, chg) => prev + toSup(chg));
        // Subscripts right after element symbols or closing parenthesis: H2SO4, Ca(OH)2, Fe2(SO4)3
        s = s.replace(/([A-Za-z\)])([0-9]+)/g, (_, prev, num) => prev + toSub(num));
        return s.replace(/\s{2,}/g, ' ').trim();
    }

    // -------------------------------------------------------------------------
    // FEATURE 2: GHOST RING PREVIEW (HOVER SNAP & AUTO-FUSION INDICATOR)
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
                const a1 = doc.atoms.find(a => a.id === b.a1);
                const a2 = doc.atoms.find(a => a.id === b.a2);
                if (!a1 || !a2) continue;
                const dx = a2.x - a1.x, dy = a2.y - a1.y;
                const bLen = Math.hypot(dx, dy);
                if (bLen < R * 0.55 || bLen > R * 1.65) continue;
                const mx = (a1.x + a2.x) * 0.5, my = (a1.y + a2.y) * 0.5;
                const apothem = bLen / (2 * Math.tan(Math.PI / n));
                const rPoly = bLen / (2 * Math.sin(Math.PI / n));
                const nx = -dy / bLen, ny = dx / bLen;
                const adj = doc.bonds
                    .filter(ob => ob.id !== b.id && (ob.a1 === a1.id || ob.a2 === a1.id || ob.a1 === a2.id || ob.a2 === a2.id))
                    .map(ob => doc.atoms.find(a => a.id === ((ob.a1 === a1.id || ob.a1 === a2.id) ? ob.a2 : ob.a1)))
                    .filter(Boolean);
                for (const side of [1, -1]) {
                    const snx = nx * side, sny = ny * side;
                    const candCx = mx + snx * apothem, candCy = my + sny * apothem;
                    const td = Math.hypot(cx - candCx, cy - candCy);
                    if (td > maxTap) continue;
                    const blocked = doc.atoms.some(a => a.id !== a1.id && a.id !== a2.id && Math.hypot(a.x - candCx, a.y - candCy) < rPoly * 0.62);
                    if (blocked) continue;
                    let pen = 0;
                    if (adj.length) {
                        const ax = adj.reduce((s, a) => s + a.x, 0) / adj.length;
                        const ay = adj.reduce((s, a) => s + a.y, 0) / adj.length;
                        if ((ax - mx) * snx + (ay - my) * sny > 6) pen = 1000;
                    }
                    const sc = td + pen;
                    if (!best || sc < best.sc) best = { bond: b, nx: snx, ny: sny, sc };
                }
            }
            if (best && best.sc < maxTap) {
                hitBond = best.bond;
                forcedDir = { nx: best.nx, ny: best.ny };
            }
        }

        if (hitBond) {
            const a1 = doc.atoms.find(a => a.id === hitBond.a1);
            const a2 = doc.atoms.find(a => a.id === hitBond.a2);
            if (a1 && a2) {
                const mx = (a1.x + a2.x) * 0.5, my = (a1.y + a2.y) * 0.5;
                const dx = a2.x - a1.x, dy = a2.y - a1.y;
                const edgeLen = Math.hypot(dx, dy) || R;
                const apothem = edgeLen / (2 * Math.tan(Math.PI / n));
                const rPoly = edgeLen / (2 * Math.sin(Math.PI / n));
                let nx = forcedDir ? forcedDir.nx : (-dy / edgeLen);
                let ny = forcedDir ? forcedDir.ny : (dx / edgeLen);
                if (!forcedDir) {
                    const adj = doc.bonds
                        .filter(b => b.id !== hitBond.id && (b.a1 === a1.id || b.a2 === a1.id || b.a1 === a2.id || b.a2 === a2.id))
                        .map(b => doc.atoms.find(a => a.id === ((b.a1 === a1.id || b.a1 === a2.id) ? b.a2 : b.a1)))
                        .filter(Boolean);
                    if (adj.length) {
                        const ax = adj.reduce((s, a) => s + a.x, 0) / adj.length;
                        const ay = adj.reduce((s, a) => s + a.y, 0) / adj.length;
                        if ((ax - mx) * nx + (ay - my) * ny > 0) { nx = -nx; ny = -ny; }
                    } else if ((cx - mx) * nx + (cy - my) * ny < 0) { nx = -nx; ny = -ny; }
                }
                const rCx = mx + nx * apothem, rCy = my + ny * apothem;
                const ang1 = Math.atan2(a1.y - rCy, a1.x - rCx);
                const ang2 = Math.atan2(a2.y - rCy, a2.x - rCx);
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

    // -------------------------------------------------------------------------
    // FEATURE 9: PRESENTATION LASER POINTER (AUTO-FADING GLOWING TRAIL)
    // -------------------------------------------------------------------------
    let laserActive = false;
    let laserDrawing = false;
    const laserPoints = [];
    let laserRafId = 0;

    function toggleLaserPointerMode(force) {
        laserActive = typeof force === 'boolean' ? force : !laserActive;
        laserDrawing = false;
        const cv = document.getElementById('chemCanvas');
        if (cv) cv.style.cursor = laserActive ? 'crosshair' : '';
        notify(laserActive ? '🔴 Đã bật Bút Laser trình chiếu (mực tự tan sau 2s · Esc để tắt)' : 'Đã tắt Bút Laser');
        if (typeof renderAll === 'function') renderAll();
    }

    function pumpLaserAnimation() {
        const now = performance.now();
        while (laserPoints.length && (now - laserPoints[0].t) > 1800) {
            laserPoints.shift();
        }
        if (typeof renderAll === 'function') renderAll();
        if (laserPoints.length > 0) {
            laserRafId = requestAnimationFrame(pumpLaserAnimation);
        } else {
            laserRafId = 0;
        }
    }

    // -------------------------------------------------------------------------
    // FEATURE 6: GOODNOTES-STYLE MAGNIFIED ZOOM BOX
    // -------------------------------------------------------------------------
    const zoomBoxState = {
        open: false,
        wx: 90,
        wy: 140,
        ww: 270,
        wh: 82,
        drawing: false,
        stroke: null
    };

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

        // Soft notebook guide lines + right auto-advance blue zone
        zctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
        zctx.lineWidth = 1;
        for (let gy = 36; gy < h; gy += 36) {
            zctx.beginPath(); zctx.moveTo(0, gy); zctx.lineTo(w, gy); zctx.stroke();
        }
        zctx.fillStyle = 'rgba(14, 165, 233, 0.10)';
        zctx.fillRect(w * 0.80, 0, w * 0.20, h);
        zctx.strokeStyle = 'rgba(14, 165, 233, 0.45)';
        zctx.setLineDash([5, 4]);
        zctx.beginPath(); zctx.moveTo(w * 0.80, 0); zctx.lineTo(w * 0.80, h); zctx.stroke();
        zctx.setLineDash([]);

        const scaleX = w / zoomBoxState.ww;
        const scaleY = h / zoomBoxState.wh;
        const scale = Math.min(scaleX, scaleY);
        const doc = typeof getDocState === 'function' ? getDocState() : null;
        if (doc && typeof drawSmoothInkStroke === 'function') {
            zctx.save();
            zctx.scale(scale, scale);
            zctx.translate(-zoomBoxState.wx, -zoomBoxState.wy);
            (doc.inkStrokes || []).forEach(st => {
                drawSmoothInkStroke(zctx, st, false);
            });
            if (zoomBoxState.stroke) {
                drawSmoothInkStroke(zctx, zoomBoxState.stroke, false);
            }
            zctx.restore();
        }
    }

    function openZoomBox() {
        zoomBoxState.open = true;
        let dock = document.getElementById('cnZoomBoxDock');
        if (!dock) {
            dock = document.createElement('div');
            dock.id = 'cnZoomBoxDock';
            dock.innerHTML = `
                <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px;flex-wrap:wrap;">
                    <div style="font-size:12px;font-weight:900;color:#38bdf8;">🔍 Kính Lúp Viết Chữ Nhỏ (GoodNotes Zoom Box · Tự trượt sang phải)</div>
                    <div style="display:flex;align-items:center;gap:5px;">
                        <button type="button" id="cnZbLeft" class="cn-ctx-chip" style="padding:4px 9px;">◀ Lùi</button>
                        <button type="button" id="cnZbRight" class="cn-ctx-chip" style="padding:4px 9px;">Tiến ▶</button>
                        <button type="button" id="cnZbNewLine" class="cn-ctx-chip" style="padding:4px 9px;background:#0284c7;color:#fff;">↵ Xuống dòng</button>
                        <button type="button" id="cnZbClose" class="cn-ctx-chip" style="padding:4px 9px;background:rgba(244,63,94,0.28);color:#fda4af;">✕ Đóng</button>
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
            document.getElementById('cnZbNewLine').onclick = () => {
                zoomBoxState.wx = 60;
                moveBox(0, 56);
            };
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
                    mode: 'ballpoint',
                    penStyle: 'ballpoint',
                    color: typeof penColor !== 'undefined' ? penColor : '#0f172a',
                    width: typeof strokeWidth === 'number' ? strokeWidth : 2.4,
                    opacity: 1,
                    points: [{ x: pt.x, y: pt.y, p: pt.p, t: 0 }],
                    _startTs: pt.t
                };
                redrawZoomBoxCanvas();
            });
            zc.addEventListener('pointermove', (ev) => {
                if (!zoomBoxState.drawing || !zoomBoxState.stroke) return;
                const pt = toPagePt(ev);
                const pts = zoomBoxState.stroke.points;
                const prev = pts[pts.length - 1];
                const fx = prev.x + (pt.x - prev.x) * 0.42;
                const fy = prev.y + (pt.y - prev.y) * 0.42;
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
                    // Auto-advance Zoom Box right when stroke finishes inside the right 20% blue zone!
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
        notify('🔍 Đã bật Kính lúp viết chữ nhỏ! Viết vào vùng xanh bên phải khung sẽ tự trượt ngang.');
    }

    function closeZoomBox() {
        zoomBoxState.open = false;
        const dock = document.getElementById('cnZoomBoxDock');
        if (dock) dock.classList.add('hidden');
        if (typeof renderAll === 'function') renderAll();
    }

    // -------------------------------------------------------------------------
    // FEATURE 3: 1-CLICK 3x TRANSPARENT PNG CLIPBOARD COPY
    // -------------------------------------------------------------------------
    async function copyTransparentChemistryPNG() {
        const doc = typeof getDocState === 'function' ? getDocState() : null;
        if (!doc) return;
        let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
        const expand = (x, y, pad = 18) => {
            if (!Number.isFinite(x) || !Number.isFinite(y)) return;
            if (x - pad < minX) minX = x - pad;
            if (y - pad < minY) minY = y - pad;
            if (x + pad > maxX) maxX = x + pad;
            if (y + pad > maxY) maxY = y + pad;
        };
        (doc.atoms || []).forEach(a => expand(a.x, a.y, 26));
        (doc.inkStrokes || []).forEach(s => (s.points || []).forEach(p => expand(p.x, p.y, (s.width || 3) + 10)));
        (doc.rxnArrows || []).forEach(r => { expand(r.x1, r.y1, 24); expand(r.x2, r.y2, 24); });
        (doc.mechArrows || []).forEach(m => { expand(m.x1, m.y1, 24); expand(m.x2, m.y2, 24); });
        (doc.textBoxes || []).forEach(tb => { expand(tb.x, tb.y, 22); expand(tb.x + Math.max(80, (tb.text || '').length * 9), tb.y + 24, 16); });

        if (!Number.isFinite(minX) || maxX <= minX || maxY <= minY) {
            notify('Trang hiện tại chưa có công thức hay nét vẽ nào để copy!');
            return;
        }
        const w = Math.min(2000, Math.ceil(maxX - minX));
        const h = Math.min(2000, Math.ceil(maxY - minY));
        const scale = 3;
        const off = document.createElement('canvas');
        off.width = Math.round(w * scale);
        off.height = Math.round(h * scale);
        const octx = off.getContext('2d');
        octx.scale(scale, scale);
        octx.translate(-minX, -minY);

        // Draw vector chemistry + ink strokes with transparent background!
        if (typeof drawPageContent === 'function') {
            drawPageContent(octx, doc, false);
        } else {
            (doc.inkStrokes || []).forEach(st => { if (typeof drawSmoothInkStroke === 'function') drawSmoothInkStroke(octx, st, false); });
            if (typeof drawChemDocument === 'function') drawChemDocument(octx, doc);
        }

        off.toBlob(async (blob) => {
            if (!blob) { notify('Không thể tạo ảnh PNG!'); return; }
            try {
                if (navigator.clipboard && typeof ClipboardItem !== 'undefined') {
                    await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
                    notify('📋 Đã copy ảnh PNG nền trong suốt (nét 3×)! Bấm Ctrl+V để dán vào Word / Slide / Zalo.');
                    return;
                }
            } catch (_) {}
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `ChemNote_Formula_${Date.now()}.png`;
            document.body.appendChild(a);
            a.click();
            setTimeout(() => { a.remove(); URL.revokeObjectURL(url); }, 1500);
            notify('💾 Đã tải ảnh PNG nền trong suốt (nét 3×) về máy!');
        }, 'image/png');
    }

    // -------------------------------------------------------------------------
    // FEATURE 4: CLEAN UP STRUCTURE (CHEMDRAW-STYLE 120° / BOND LENGTH NORMALIZER)
    // -------------------------------------------------------------------------
    function cleanUpChemStructure() {
        const doc = typeof getDocState === 'function' ? getDocState() : null;
        if (!doc || !Array.isArray(doc.atoms) || doc.atoms.length < 2 || !Array.isArray(doc.bonds) || !doc.bonds.length) {
            notify('Chưa có cấu trúc hóa học nào trên trang để nắn đẹp!');
            return;
        }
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

        // BFS from each connected component: snap non-cycle branch angles to nearest 30° & exact BOND_LENGTH
        const visited = new Set();
        const stepAng = Math.PI / 6; // 30° (ChemDraw grid)
        for (const startAtom of doc.atoms) {
            if (visited.has(startAtom.id)) continue;
            const queue = [startAtom.id];
            visited.add(startAtom.id);
            while (queue.length) {
                const curId = queue.shift();
                const cur = atomMap.get(curId);
                const neighbors = adj.get(curId) || [];
                for (const nxtId of neighbors) {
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
        notify('✨ Đã nắn đều độ dài liên kết & góc chuẩn 120°/30°!');
    }

    // -------------------------------------------------------------------------
    // FEATURE 8: AUTO-STAMP MOLECULAR FORMULA + MOLAR MASS (M) + UNSATURATION (k)
    // -------------------------------------------------------------------------
    function stampMolecularFormulaLabels() {
        const doc = typeof getDocState === 'function' ? getDocState() : null;
        if (!doc || !Array.isArray(doc.atoms) || !doc.atoms.length) {
            notify('Chưa có phân tử nào trên trang để phân tích!');
            return;
        }
        if (typeof saveHistorySnapshot === 'function') saveHistorySnapshot();
        const atomMap = new Map(doc.atoms.map(a => [a.id, a]));
        const adj = new Map();
        const bondOrderSum = new Map();
        doc.atoms.forEach(a => { adj.set(a.id, []); bondOrderSum.set(a.id, 0); });
        (doc.bonds || []).forEach(b => {
            const ord = Number(b.order) || 1;
            if (adj.has(b.a1) && adj.has(b.a2)) {
                adj.get(b.a1).push(b.a2);
                adj.get(b.a2).push(b.a1);
                bondOrderSum.set(b.a1, bondOrderSum.get(b.a1) + ord);
                bondOrderSum.set(b.a2, bondOrderSum.get(b.a2) + ord);
            }
        });

        const visited = new Set();
        let stamped = 0;
        for (const root of doc.atoms) {
            if (visited.has(root.id)) continue;
            const comp = [];
            const q = [root.id];
            visited.add(root.id);
            while (q.length) {
                const id = q.shift();
                comp.push(atomMap.get(id));
                for (const nb of (adj.get(id) || [])) {
                    if (!visited.has(nb)) { visited.add(nb); q.push(nb); }
                }
            }
            if (comp.length < 2) continue;
            const counts = {};
            const addEl = (el, cnt) => { counts[el] = (counts[el] || 0) + cnt; };
            let minX = Infinity, maxX = -Infinity, maxY = -Infinity;
            for (const a of comp) {
                if (a.x < minX) minX = a.x;
                if (a.x > maxX) maxX = a.x;
                if (a.y > maxY) maxY = a.y;
                const rawLbl = String(a.label || 'C').replace(/[₀-₉⁰-⁹⁺⁻+-]/g, '').trim() || 'C';
                // Parse simple group labels like OH, COOH, NH2, NO2, OMe, CH3, Cl, Br
                const groupExpansions = {
                    OH: { O: 1, H: 1 }, COOH: { C: 1, O: 2, H: 1 }, CHO: { C: 1, O: 1, H: 1 },
                    NH2: { N: 1, H: 2 }, NO2: { N: 1, O: 2 }, OMe: { C: 1, O: 1, H: 3 },
                    OCH3: { C: 1, O: 1, H: 3 }, CH3: { C: 1, H: 3 }, CN: { C: 1, N: 1 },
                    Ph: { C: 6, H: 5 }, SO3H: { S: 1, O: 3, H: 1 }
                };
                if (groupExpansions[rawLbl]) {
                    Object.entries(groupExpansions[rawLbl]).forEach(([el, c]) => addEl(el, c));
                } else {
                    const el = ATOM_WEIGHTS[rawLbl] ? rawLbl : 'C';
                    addEl(el, 1);
                    const val = DEFAULT_VALENCE[el] || 0;
                    const implH = Math.max(0, val - (bondOrderSum.get(a.id) || 0));
                    if (implH > 0) addEl('H', implH);
                }
            }
            // Hill formula: C, H, then alphabetical
            const keys = Object.keys(counts).filter(k => counts[k] > 0);
            const ordered = [];
            if (counts.C) ordered.push('C');
            if (counts.H) ordered.push('H');
            keys.filter(k => k !== 'C' && k !== 'H').sort().forEach(k => ordered.push(k));
            const formula = ordered.map(el => el + (counts[el] > 1 ? toSub(counts[el]) : '')).join('');
            let mass = 0;
            ordered.forEach(el => { mass += (ATOM_WEIGHTS[el] || 12) * counts[el]; });
            const C = counts.C || 0, H = counts.H || 0, N = counts.N || 0;
            const X = (counts.F || 0) + (counts.Cl || 0) + (counts.Br || 0) + (counts.I || 0);
            const kVal = C > 0 ? Math.max(0, (2 * C + 2 + N - H - X) / 2) : 0;
            const labelTxt = `${formula} · M = ${mass.toFixed(1)} · k = ${Number.isInteger(kVal) ? kVal : kVal.toFixed(1)}`;
            addTextItemToPage(Math.max(24, (minX + maxX) * 0.5 - 80), maxY + 26, labelTxt, { fontSize: 13, bold: true, color: '#0369a1' });
            stamped++;
        }
        if (stamped > 0) {
            if (typeof persistLibrary === 'function') persistLibrary();
            if (typeof renderAll === 'function') renderAll();
            notify(`🏷️ Đã dán nhãn Công thức · M · k cho ${stamped} phân tử!`);
        } else {
            notify('Hãy vẽ ít nhất 1 phân tử (từ 2 nguyên tử trở lên) để dán nhãn!');
        }
    }

    // -------------------------------------------------------------------------
    // FEATURE 5: ZEN MODE & MULTI-PAGE A4 PDF EXPORT
    // -------------------------------------------------------------------------
    function toggleZenMode(force) {
        const isZen = typeof force === 'boolean' ? force : !document.body.classList.contains('chemnote-zen-mode');
        document.body.classList.toggle('chemnote-zen-mode', isZen);
        let pill = document.getElementById('cnZenExitPill');
        if (isZen && !pill) {
            pill = document.createElement('button');
            pill.id = 'cnZenExitPill';
            pill.textContent = '✕ Thoát chế độ Tập trung (Alt+Z)';
            pill.onclick = () => toggleZenMode(false);
            document.body.appendChild(pill);
        }
        if (pill) pill.style.display = isZen ? 'block' : 'none';
        setTimeout(() => { if (typeof resizeCanvas === 'function') resizeCanvas(); if (typeof renderAll === 'function') renderAll(); }, 60);
        notify(isZen ? '🧘 Đã bật Chế độ Tập trung (Alt+Z để thoát)' : 'Đã thoát Chế độ Tập trung');
    }

    function exportNotebookToPDF() {
        const nb = typeof getActiveNotebook === 'function' ? getActiveNotebook() : null;
        if (!nb || !Array.isArray(nb.pages) || !nb.pages.length) {
            notify('Không có trang vở nào để xuất PDF!');
            return;
        }
        const imgs = [];
        const scale = 2;
        nb.pages.forEach((pg) => {
            const cfg = typeof getPagePaperConfig === 'function' ? getPagePaperConfig(pg) : { width: 794, height: 1123, isDark: false };
            const pw = cfg.width || 794, ph = cfg.height || 1123;
            const c = document.createElement('canvas');
            c.width = Math.round(pw * scale);
            c.height = Math.round(ph * scale);
            const g = c.getContext('2d');
            g.scale(scale, scale);
            if (typeof drawPaperBackground === 'function') drawPaperBackground(g, pg);
            else { g.fillStyle = '#ffffff'; g.fillRect(0, 0, pw, ph); }
            const doc = pg.content || {};
            if (typeof drawPageContent === 'function') drawPageContent(g, doc, !!cfg.isDark);
            else {
                (doc.inkStrokes || []).forEach(st => { if (typeof drawSmoothInkStroke === 'function') drawSmoothInkStroke(g, st, !!cfg.isDark); });
                if (typeof drawChemDocument === 'function') drawChemDocument(g, doc);
            }
            imgs.push(c.toDataURL('image/png'));
        });
        const win = window.open('', '_blank');
        if (!win) {
            notify('Trình duyệt đang chặn cửa sổ in PDF — hãy cho phép Pop-up rồi bấm lại!');
            return;
        }
        win.document.write(`<!DOCTYPE html><html><head><title>${(nb.title || 'ChemNote').replace(/</g, '&lt;')} — PDF</title>
            <style>@page{size:A4;margin:0}body{margin:0;background:#111}img{display:block;width:210mm;height:auto;page-break-after:always;margin:0 auto;background:#fff}img:last-child{page-break-after:auto}</style>
            </head><body>${imgs.map(src => `<img src="${src}">`).join('')}
            <script>window.onload=function(){setTimeout(function(){window.print();},350);};<\/script></body></html>`);
        win.document.close();
        notify(`📄 Đã tạo bản in PDF A4 (${imgs.length} trang)! Chọn "Save as PDF" để lưu.`);
    }

    // -------------------------------------------------------------------------
    // FEATURE 10: 1-CLICK CHEMISTRY TEMPLATES (CHAIN / ION TABLE / MECHANISM)
    // -------------------------------------------------------------------------
    function insertChemTemplate(kind) {
        const doc = typeof getDocState === 'function' ? getDocState() : null;
        if (!doc) return;
        if (typeof saveHistorySnapshot === 'function') saveHistorySnapshot();
        if (!Array.isArray(doc.rxnArrows)) doc.rxnArrows = [];
        if (!Array.isArray(doc.inkStrokes)) doc.inkStrokes = [];
        const baseY = 170;

        const addBoxStroke = (x, y, w, h, col = '#0284c7') => {
            doc.inkStrokes.push({
                id: typeof genId === 'function' ? genId('ink') : ('ink_' + Date.now() + Math.random()),
                mode: 'ballpoint', penStyle: 'ballpoint', color: col, width: 2.0, opacity: 1,
                snappedShape: { type: 'rect' },
                points: [{ x, y }, { x: x + w, y }, { x: x + w, y: y + h }, { x, y: y + h }, { x, y }]
            });
        };

        if (kind === 'chain') {
            const labels = ['Chất A', 'Chất B', 'Chất C', 'Sản phẩm D'];
            labels.forEach((lbl, i) => {
                const bx = 55 + i * 180;
                addBoxStroke(bx, baseY, 110, 52, '#0284c7');
                addTextItemToPage(bx + 18, baseY + 18, lbl, { fontSize: 14, bold: true, color: '#0f172a' });
                if (i < labels.length - 1) {
                    doc.rxnArrows.push({
                        id: typeof genId === 'function' ? genId('rxn') : ('rxn_' + Date.now() + i),
                        x1: bx + 116, y1: baseY + 26, x2: bx + 174, y2: baseY + 26,
                        type: 'normal', topText: `(${i + 1}) t°, xt`, botText: '', color: '#0f172a'
                    });
                }
            });
            notify('🧪 Đã chèn khung Chuỗi Chuyển Hóa (A → B → C → D)!');
        } else if (kind === 'ion_table') {
            const cols = ['Chất / Ion', 'Thuốc thử', 'Hiện tượng', 'PTHH minh họa'];
            const colW = [130, 145, 195, 220];
            let cx = 50;
            const totalW = colW.reduce((a, b) => a + b, 0);
            for (let r = 0; r <= 4; r++) {
                const ry = baseY + r * 42;
                doc.inkStrokes.push({
                    id: typeof genId === 'function' ? genId('ink') : ('ink_h_' + r + '_' + Date.now()),
                    mode: 'ballpoint', penStyle: 'ballpoint', color: r <= 1 ? '#0284c7' : '#64748b', width: r <= 1 ? 2.2 : 1.4, opacity: 1,
                    snappedShape: { type: 'line' }, points: [{ x: 50, y: ry }, { x: 50 + totalW, y: ry }]
                });
            }
            for (let ci = 0; ci <= cols.length; ci++) {
                doc.inkStrokes.push({
                    id: typeof genId === 'function' ? genId('ink') : ('ink_v_' + ci + '_' + Date.now()),
                    mode: 'ballpoint', penStyle: 'ballpoint', color: '#64748b', width: 1.4, opacity: 1,
                    snappedShape: { type: 'line' }, points: [{ x: cx, y: baseY }, { x: cx, y: baseY + 168 }]
                });
                if (ci < cols.length) {
                    addTextItemToPage(cx + 10, baseY + 13, cols[ci], { fontSize: 13, bold: true, color: '#0369a1' });
                    cx += colW[ci];
                }
            }
            notify('📊 Đã chèn Bảng Nhận Biết Hóa Học (4 cột)!');
        } else if (kind === 'mechanism') {
            const steps = ['Bước 1: Hoạt hóa / Tấn công nucleophin', 'Bước 2: Trạng thái trung gian (Cacbcation / Tứ diện)', 'Bước 3: Tách nhóm xuất → Sản phẩm chính'];
            steps.forEach((st, idx) => {
                const sy = baseY + idx * 125;
                addBoxStroke(55, sy, 680, 96, idx === 2 ? '#059669' : '#0284c7');
                addTextItemToPage(68, sy + 10, st, { fontSize: 13, bold: true, color: idx === 2 ? '#047857' : '#0369a1' });
            });
            notify('🧬 Đã chèn Khung Cơ Chế Phản Ứng 3 bước!');
        }
        if (typeof persistLibrary === 'function') persistLibrary();
        if (typeof renderAll === 'function') renderAll();
    }

    // -------------------------------------------------------------------------
    // FEATURE 1: SMART RIGHT-CLICK CONTEXT MENU (ATOMS / BONDS / CANVAS)
    // -------------------------------------------------------------------------
    function hideContextMenu() {
        const m = document.getElementById('cnContextMenu');
        if (m) m.remove();
    }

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
                const b = document.createElement('button');
                b.className = 'cn-ctx-chip';
                b.textContent = lbl;
                b.onclick = () => applyMutation(() => { hitAtom.label = lbl; });
                grid.appendChild(b);
            });
            const addRow = (txt, fn, danger = false) => {
                const b = document.createElement('button');
                b.className = 'cn-ctx-item' + (danger ? ' danger' : '');
                b.textContent = txt;
                b.onclick = fn;
                menu.appendChild(b);
            };
            addRow('➕ Gắn điện tích (+)', () => applyMutation(() => { hitAtom.charge = (hitAtom.charge || 0) + 1; }));
            addRow('➖ Gắn điện tích (−)', () => applyMutation(() => { hitAtom.charge = (hitAtom.charge || 0) - 1; }));
            addRow('⬡ Gắn vòng Benzen vào đỉnh', () => { hideContextMenu(); if (typeof stampRingAt === 'function') stampRingAt(hitAtom.x, hitAtom.y, 'benzene'); });
            addRow('🗑 Xóa nguyên tử này', () => applyMutation(() => {
                doc.atoms = doc.atoms.filter(a => a.id !== hitAtom.id);
                doc.bonds = doc.bonds.filter(b => b.a1 !== hitAtom.id && b.a2 !== hitAtom.id);
            }), true);
        } else if (hitBond) {
            menu.innerHTML = `<div class="cn-ctx-title">🔗 Liên kết (Bậc ${hitBond.order || 1})</div>`;
            const addRow = (txt, fn, danger = false) => {
                const b = document.createElement('button');
                b.className = 'cn-ctx-item' + (danger ? ' danger' : '');
                b.textContent = txt;
                b.onclick = fn;
                menu.appendChild(b);
            };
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
            addRow('🗑 Xóa liên kết này', () => applyMutation(() => {
                doc.bonds = doc.bonds.filter(b => b.id !== hitBond.id);
            }), true);
        } else {
            menu.innerHTML = `<div class="cn-ctx-title">⚡ Thao tác nhanh ChemNote Pro</div>`;
            const addRow = (txt, fn) => {
                const b = document.createElement('button');
                b.className = 'cn-ctx-item';
                b.textContent = txt;
                b.onclick = () => { hideContextMenu(); fn(); };
                menu.appendChild(b);
            };
            addRow('📋 Copy ảnh PNG trong suốt (3×)', copyTransparentChemistryPNG);
            addRow('✨ Nắn đẹp công thức (120°)', cleanUpChemStructure);
            addRow('🏷️ Dán nhãn Công thức · M · k', stampMolecularFormulaLabels);
            addRow('🔍 Kính lúp viết chữ nhỏ', openZoomBox);
            addRow(laserActive ? '⭕ Tắt Bút Laser' : '🔴 Bật Bút Laser trình chiếu', () => toggleLaserPointerMode());
            addRow('🧘 Chế độ Tập trung (Zen)', () => toggleZenMode());
            addRow('📄 Xuất PDF cả quyển vở A4', exportNotebookToPDF);
        }
        document.body.appendChild(menu);
    }

    // -------------------------------------------------------------------------
    // PRO POWER TOOLS MODAL (ALL 10 FEATURES IN ONE CLEAN HUB)
    // -------------------------------------------------------------------------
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
                            <div class="font-extrabold text-sm" style="color:var(--text-main);">⚡ Bộ Tiện Ích Pro ChemNote (v15.19.0)</div>
                            <div class="text-[11px]" style="color:var(--text-muted);">10 công cụ tối ưu hóa việc vẽ Hóa học, viết chữ &amp; giảng dạy trên PC / iPad</div>
                        </div>
                        <button onclick="document.getElementById('cnProToolsModal').classList.add('hidden')" class="w-8 h-8 rounded-lg text-sm font-bold" style="background:rgba(148,163,184,0.16);color:var(--text-main);">✕</button>
                    </div>
                    <div class="flex-1 overflow-y-auto p-4 space-y-3 text-xs">
                        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            <button type="button" id="cnBtnZoomBox" class="p-3 rounded-xl border border-sky-400/35 bg-sky-500/10 hover:bg-sky-500/20 text-left transition">
                                <div class="font-extrabold text-sky-300">🔍 Kính Lúp Viết Chữ Nhỏ (Zoom Box)</div>
                                <div class="text-[11px] text-slate-300 mt-0.5">Phóng to khung viết ở cạnh dưới, tự trượt ngang chuẩn GoodNotes.</div>
                            </button>
                            <button type="button" id="cnBtnCopyPng" class="p-3 rounded-xl border border-emerald-400/35 bg-emerald-500/10 hover:bg-emerald-500/20 text-left transition">
                                <div class="font-extrabold text-emerald-300">📋 Copy Ảnh PNG Nền Trong Suốt (3×)</div>
                                <div class="text-[11px] text-slate-300 mt-0.5">Phím tắt Ctrl+Shift+C — dán thẳng vào Word, Slide, Zalo.</div>
                            </button>
                            <button type="button" id="cnBtnCleanUp" class="p-3 rounded-xl border border-amber-400/35 bg-amber-500/10 hover:bg-amber-500/20 text-left transition">
                                <div class="font-extrabold text-amber-300">✨ Nắn Đẹp Công Thức (Clean Up 120°)</div>
                                <div class="text-[11px] text-slate-300 mt-0.5">Phím tắt Ctrl+Shift+K — căn đều độ dài &amp; góc liên kết chuẩn ChemDraw.</div>
                            </button>
                            <button type="button" id="cnBtnFormulaTag" class="p-3 rounded-xl border border-indigo-400/35 bg-indigo-500/10 hover:bg-indigo-500/20 text-left transition">
                                <div class="font-extrabold text-indigo-300">🏷️ Dán Nhãn CTPT · M · Độ Bất Bão Hòa (k)</div>
                                <div class="text-[11px] text-slate-300 mt-0.5">Tự tính CₓHᵧO𝓏, M (g/mol), k và dán nhãn ngay dưới hình vẽ.</div>
                            </button>
                            <button type="button" id="cnBtnLaser" class="p-3 rounded-xl border border-rose-400/35 bg-rose-500/10 hover:bg-rose-500/20 text-left transition">
                                <div class="font-extrabold text-rose-300">🔴 Bút Laser Trình Chiếu (Tự Tan Sau 2s)</div>
                                <div class="text-[11px] text-slate-300 mt-0.5">Khoanh chỉ nổi bật khi dạy học / quay video, không làm bẩn vở.</div>
                            </button>
                            <button type="button" id="cnBtnZenPdf" class="p-3 rounded-xl border border-purple-400/35 bg-purple-500/10 hover:bg-purple-500/20 text-left transition">
                                <div class="font-extrabold text-purple-300">🧘 Chế Độ Tập Trung (Zen Mode · Alt+Z)</div>
                                <div class="text-[11px] text-slate-300 mt-0.5">Ẩn toàn bộ thanh thừa để trang giấy rộng tối đa 100%.</div>
                            </button>
                        </div>

                        <!-- Auto-Subscript Chemistry Text Box -->
                        <div class="p-3 rounded-xl border border-sky-400/30 bg-slate-900/60 space-y-2">
                            <div class="font-extrabold text-sky-300">⚗️ Gõ Phương Trình / Công Thức Tự Động Chỉ Số (Auto-Subscript)</div>
                            <div class="flex gap-2">
                                <input id="cnAutoSubInput" type="text" placeholder="VD: Fe2(SO4)3 + 6NaOH -> 2Fe(OH)3 + 3Na2SO4 hoặc Cr2O7^2-" class="flex-1 h-9 px-3 rounded-lg bg-slate-950/90 border border-white/15 text-white text-xs outline-none" />
                                <button type="button" id="cnAutoSubInsertBtn" class="px-3.5 h-9 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-black text-xs shrink-0">Chèn ra giấy</button>
                            </div>
                            <div id="cnAutoSubPreview" class="text-xs font-bold text-emerald-300 min-h-[18px]">Xem trước: H₂SO₄ + BaCl₂ → BaSO₄ + 2HCl</div>
                        </div>

                        <!-- 1-Click Chem Templates + Multi-Page PDF -->
                        <div class="p-3 rounded-xl border border-white/10 bg-slate-900/50 space-y-2">
                            <div class="font-extrabold text-amber-300">📐 Mẫu Khung Hóa Học 1-Chạm &amp; Xuất PDF A4</div>
                            <div class="flex flex-wrap gap-2">
                                <button type="button" id="cnTplChain" class="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-sky-600 text-white font-bold text-[11px]">🧪 Chuỗi A → B → C → D</button>
                                <button type="button" id="cnTplIon" class="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-sky-600 text-white font-bold text-[11px]">📊 Bảng Nhận Biết 4 Cột</button>
                                <button type="button" id="cnTplMech" class="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-sky-600 text-white font-bold text-[11px]">🧬 Khung Cơ Chế 3 Bước</button>
                                <button type="button" id="cnBtnPdfExport" class="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-[11px]">📄 Xuất PDF Nguyên Quyển Vở</button>
                            </div>
                        </div>

                        <div class="text-[11px] text-slate-400 px-1">
                            💡 <b>Mẹo PC:</b> Bấm <b>Chuột phải</b> trực tiếp lên nguyên tử / liên kết để đổi nhanh bậc liên kết, nhóm chức &amp; ghép vòng; rê chuột công cụ <b>Vòng</b> gần vòng cũ sẽ hiện <b>Bóng mờ xem trước</b>!
                        </div>
                    </div>
                </div>
            `;
            document.body.appendChild(modal);

            const closeAnd = (fn) => () => { modal.classList.add('hidden'); fn(); };
            document.getElementById('cnBtnZoomBox').onclick = closeAnd(openZoomBox);
            document.getElementById('cnBtnCopyPng').onclick = closeAnd(copyTransparentChemistryPNG);
            document.getElementById('cnBtnCleanUp').onclick = closeAnd(cleanUpChemStructure);
            document.getElementById('cnBtnFormulaTag').onclick = closeAnd(stampMolecularFormulaLabels);
            document.getElementById('cnBtnLaser').onclick = closeAnd(() => toggleLaserPointerMode());
            document.getElementById('cnBtnZenPdf').onclick = closeAnd(() => toggleZenMode());
            document.getElementById('cnTplChain').onclick = closeAnd(() => insertChemTemplate('chain'));
            document.getElementById('cnTplIon').onclick = closeAnd(() => insertChemTemplate('ion_table'));
            document.getElementById('cnTplMech').onclick = closeAnd(() => insertChemTemplate('mechanism'));
            document.getElementById('cnBtnPdfExport').onclick = closeAnd(exportNotebookToPDF);

            const subIn = document.getElementById('cnAutoSubInput');
            const subPrev = document.getElementById('cnAutoSubPreview');
            subIn.addEventListener('input', () => {
                subPrev.textContent = 'Xem trước: ' + (formatChemFormulaText(subIn.value) || '...');
            });
            document.getElementById('cnAutoSubInsertBtn').onclick = () => {
                const formatted = formatChemFormulaText(subIn.value);
                if (!formatted) { notify('Hãy nhập công thức trước!'); return; }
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

    // -------------------------------------------------------------------------
    // RENDER OVERLAY HOOK (GHOST RING + LASER TRAIL + ZOOM BOX TARGET)
    // -------------------------------------------------------------------------
    window.renderChemNoteProOverlays = function (targetCtx) {
        if (!targetCtx) return;

        // 1. Ghost Ring Preview when hovering with Ring Tool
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

        // 2. Zoom Box target rectangle on main page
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

        // 3. Presentation Laser Pointer glowing fading trail
        if (laserPoints.length > 1) {
            const now = performance.now();
            targetCtx.save();
            targetCtx.lineCap = 'round';
            targetCtx.lineJoin = 'round';
            for (let i = 1; i < laserPoints.length; i++) {
                const p0 = laserPoints[i - 1], p1 = laserPoints[i];
                if (p1.break) continue;
                const age = now - p1.t;
                const alpha = Math.max(0, 1 - age / 1800);
                if (alpha <= 0.01) continue;
                targetCtx.strokeStyle = `rgba(244, 63, 94, ${alpha * 0.38})`;
                targetCtx.lineWidth = 10 * alpha + 2;
                targetCtx.beginPath(); targetCtx.moveTo(p0.x, p0.y); targetCtx.lineTo(p1.x, p1.y); targetCtx.stroke();
                targetCtx.strokeStyle = `rgba(255, 255, 255, ${alpha * 0.92})`;
                targetCtx.lineWidth = 3 * alpha + 0.8;
                targetCtx.beginPath(); targetCtx.moveTo(p0.x, p0.y); targetCtx.lineTo(p1.x, p1.y); targetCtx.stroke();
            }
            targetCtx.restore();
        }
    };

    // -------------------------------------------------------------------------
    // CANVAS & KEYBOARD EVENT WIRING
    // -------------------------------------------------------------------------
    function bindProEvents() {
        const cv = document.getElementById('chemCanvas');
        if (!cv) return;

        cv.addEventListener('contextmenu', (e) => {
            e.preventDefault();
            openSmartContextMenu(e.clientX, e.clientY);
        });

        cv.addEventListener('pointermove', (e) => {
            if (window.unifiedTool === 'chem_ring') {
                const pt = getCanvasLocalWorld(e.clientX, e.clientY);
                if (pt) {
                    ghostHoverPos = pt;
                    if (typeof renderAll === 'function') renderAll();
                }
            } else if (ghostHoverPos) {
                ghostHoverPos = null;
            }
            if (laserActive && laserDrawing) {
                e.stopImmediatePropagation();
                const pt = getCanvasLocalWorld(e.clientX, e.clientY);
                if (pt) {
                    laserPoints.push({ x: pt.x, y: pt.y, t: performance.now(), break: false });
                    if (!laserRafId) laserRafId = requestAnimationFrame(pumpLaserAnimation);
                }
            }
        }, true);

        cv.addEventListener('pointerdown', (e) => {
            hideContextMenu();
            if (laserActive && e.button === 0) {
                e.preventDefault();
                e.stopImmediatePropagation();
                laserDrawing = true;
                const pt = getCanvasLocalWorld(e.clientX, e.clientY);
                if (pt) {
                    laserPoints.push({ x: pt.x, y: pt.y, t: performance.now(), break: true });
                    if (!laserRafId) laserRafId = requestAnimationFrame(pumpLaserAnimation);
                }
            }
        }, true);

        window.addEventListener('pointerup', () => { laserDrawing = false; });
        window.addEventListener('click', (e) => {
            if (!e.target.closest || !e.target.closest('#cnContextMenu')) hideContextMenu();
        });

        window.addEventListener('keydown', (e) => {
            const tag = (e.target && e.target.tagName || '').toUpperCase();
            if (tag === 'INPUT' || tag === 'TEXTAREA') return;
            if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.code === 'KeyC') {
                e.preventDefault();
                copyTransparentChemistryPNG();
            } else if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.code === 'KeyK') {
                e.preventDefault();
                cleanUpChemStructure();
            } else if (e.altKey && e.code === 'KeyZ') {
                e.preventDefault();
                toggleZenMode();
            } else if (e.code === 'Escape') {
                hideContextMenu();
                if (laserActive) toggleLaserPointerMode(false);
                if (document.body.classList.contains('chemnote-zen-mode')) toggleZenMode(false);
                document.getElementById('cnProToolsModal')?.classList.add('hidden');
            }
        });
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bindProEvents);
    else bindProEvents();

    // Expose globals cleanly
    window.openChemProToolsModal = openChemProToolsModal;
    window.copyTransparentChemistryPNG = copyTransparentChemistryPNG;
    window.cleanUpChemStructure = cleanUpChemStructure;
    window.stampMolecularFormulaLabels = stampMolecularFormulaLabels;
    window.toggleZenMode = toggleZenMode;
    window.exportNotebookToPDF = exportNotebookToPDF;
    window.openZoomBox = openZoomBox;
    window.closeZoomBox = closeZoomBox;
    window.toggleLaserPointerMode = toggleLaserPointerMode;
    window.insertChemTemplate = insertChemTemplate;
    window.formatChemFormulaText = formatChemFormulaText;
})();
