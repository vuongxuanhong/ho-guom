import * as THREE from 'three';
import { canvasTex } from './util.js?v=27ca3b94';

// sign texts; slot index = position in list
export const SIGNS = [
  { t: 'BƯU ĐIỆN HÀ NỘI', pal: ['#f4efe2', '#9a1b1b'] },
  { t: 'HÀ NỘI – NGÀN NĂM VĂN HIẾN', pal: ['#b71c1c', '#ffe082'] },
  { t: 'PHỞ BÒ GIA TRUYỀN', s: 'Tái · Chín · Nạm · Gầu' },
  { t: 'BÚN CHẢ HÀNG MÀNH' }, { t: 'CÀ PHÊ TRỨNG', s: 'Cafe · Giảng' }, { t: 'KEM CỐC', s: 'Kem que · Sữa chua' },
  { t: 'NHÀ SÁCH', s: 'Sách · Báo · Văn phòng phẩm' }, { t: 'VÀNG BẠC ĐÁ QUÝ', pal: ['#b71c1c', '#ffd54f'] },
  { t: 'MAY ĐO ÁO DÀI' }, { t: 'NHÀ THUỐC', s: 'Tân dược · Đông y', pal: ['#1b5e20', '#ffffff'] },
  { t: 'KHÁCH SẠN HỒ GƯƠM', s: 'HOTEL' }, { t: 'BÁNH MÌ PATE' }, { t: 'LỤA HÀ ĐÔNG' }, { t: 'TẠP HÓA' },
  { t: 'ĐIỆN THOẠI DI ĐỘNG' }, { t: 'TRÀ CHANH', s: 'Hướng dương · Nhân trần' }, { t: 'BÚN THANG' }, { t: 'CHÈ BỐN MÙA' },
  { t: 'GIÀY DÉP' }, { t: 'NHÀ HÀNG', s: 'Đặc sản Hà Thành' }, { t: 'XÔI YẾN' }, { t: 'TRANH SƠN MÀI' },
  { t: 'MÁY ẢNH – ĐỒNG HỒ' }, { t: 'NGÂN HÀNG', pal: ['#004d40', '#ffffff'] }, { t: 'BÁNH CUỐN NÓNG' }, { t: 'CHẢ CÁ' },
  { t: 'QUÀ LƯU NIỆM', s: 'Souvenir' }, { t: 'NƯỚC MÍA' }, { t: 'ÔMAI – Ô MAI', s: 'Hàng Đường' }, { t: 'KÍNH MẮT' },
  { t: 'MŨ BẢO HIỂM' }, { t: 'SỬA ĐỒNG HỒ' }, { t: 'PHOTO – IN ẤN' }, { t: 'BIA HƠI', s: 'Hà Nội', pal: ['#f9a825', '#3e2723'] },
  { t: 'GỐM BÁT TRÀNG' }, { t: 'TRÀ SEN TÂY HỒ' }, { t: 'BÁNH CỐM', s: 'Hàng Than' }, { t: 'ĐẠI LÝ VÉ MÁY BAY' },
  { t: 'NEM CHUA' }, { t: 'CẮT TÓC' }, { t: 'NỘI THẤT' }, { t: 'BÚN ỐC' },
  { t: 'MIẾN LƯƠN' }, { t: 'SỐ 1' }, { t: 'CHÁO SƯỜN' }, { t: 'TRÀ ĐÁ' }, { t: 'HIỆU ẢNH' }, { t: 'SƠN MÀI – KHẢM TRAI' },
  { t: 'PHỐ HÀNG ĐÀO', street: 'Hàng Đào', pal: ['#1a3a8a', '#ffffff'] },
  { t: 'PHỐ CẦU GỖ', street: 'Cầu Gỗ', pal: ['#1a3a8a', '#ffffff'] },
  { t: 'PHỐ HÀNG GAI', street: 'Hàng Gai', pal: ['#1a3a8a', '#ffffff'] },
  { t: 'PHỐ HÀNG TRỐNG', street: 'Hàng Trống', pal: ['#1a3a8a', '#ffffff'] },
  { t: 'PHỐ NHÀ THỜ', street: 'Nhà Thờ', pal: ['#1a3a8a', '#ffffff'] },
  { t: 'PHỐ TRÀNG THI', street: 'Tràng Thi', pal: ['#1a3a8a', '#ffffff'] },
  { t: 'PHỐ BÀ TRIỆU', street: 'Bà Triệu', pal: ['#1a3a8a', '#ffffff'] },
  { t: 'PHỐ TRÀNG TIỀN', street: 'Tràng Tiền', pal: ['#1a3a8a', '#ffffff'] },
  { t: 'PHỐ ĐINH LỄ', street: 'Đinh Lễ', pal: ['#1a3a8a', '#ffffff'] },
  { t: 'PHỐ LÒ SŨ', street: 'Lò Sũ', pal: ['#1a3a8a', '#ffffff'] },
];
// Real places on the streets around the lake (researched Dec 2026; closed ones left out, e.g. Kem Tràng Tiền at no. 35).
// no = house number; odd and even numbers stand on opposite sides of a street. Old-Quarter streets get the
// sober dark-wood boards with gold letters that the Old Quarter rules call for (max 0.8 m tall, above the door).
const WOOD = ['#4a2a16', '#f0c45a'];
export const NAMED = [
  { street: 'Đinh Tiên Hoàng', no: 13, t: 'CAFÉ ĐINH', s: 'Cà phê trứng · tầng 2', pal: ['#f3e3b5', '#6b2a12'] },
  { street: 'Lê Thái Tổ', no: 4, t: 'CAFE BALCONY', s: 'Ngắm Hồ Gươm', pal: ['#1d3b2a', '#f4ead0'] },
  { street: 'Hàng Khay', no: 9, t: "L'ÉTAGE CAFÉ", pal: ['#2b2b2b', '#f2d38a'] },
  { street: 'Hàng Khay', no: 15, t: 'SPRING15', s: 'Cà phê', pal: ['#f5f1e6', '#2e5d3a'] },
  { street: 'Tràng Tiền', no: 24, t: "L'ESPACE", s: 'Trung tâm Văn hóa Pháp', pal: ['#f7f4ec', '#1c3f8c'] },
  { street: 'Tràng Tiền', no: 44, t: 'KEM TRÀNG TIỀN', s: 'Từ năm 1958', pal: ['#0d47a1', '#ffffff'] },
  { street: 'Tràng Tiền', no: 46, t: 'PHÒNG TRIỂN LÃM', s: 'Mỹ thuật', pal: ['#8a1c1c', '#fff4dc'] },
  { street: 'Hàng Đào', no: 10, t: 'ĐÔNG KINH NGHĨA THỤC', s: 'Nhà số 10 · 1907', pal: WOOD },
  { street: 'Hàng Đào', no: 31, t: 'THỜI TRANG HÀNG ĐÀO', pal: WOOD },
  { street: 'Hàng Đào', no: 111, t: 'LA SOIE COFFEE', pal: WOOD },
  { street: 'Cầu Gỗ', no: 40, t: 'BÚN CHẢ', s: 'Cầu Gỗ', pal: WOOD },
  { street: 'Hàng Gai', no: 11, t: 'CAFÉ PHỐ CỔ', s: 'Cà phê trứng · ngắm hồ', pal: WOOD },
  { street: 'Hàng Gai', no: 61, t: 'TÂN MỸ DESIGN', s: 'Thêu tay · Lụa', pal: WOOD },
  { street: 'Hàng Gai', no: 65, t: 'INDOCHINA SILK', pal: WOOD },
  { street: 'Hàng Gai', no: 85, t: 'ĐÌNH CỔ VŨ', pal: ['#7a1f14', '#f0c45a'] },
  { street: 'Hàng Trống', no: 5, t: 'BÚN THANG', pal: WOOD },
  { street: 'Hàng Trống', no: 8, t: 'PHỞ BƯNG', s: 'Hàng Trống', pal: WOOD },
  { street: 'Hàng Trống', no: 29, t: 'MẸT', s: 'Vietnamese Restaurant', pal: WOOD },
  { street: 'Nhà Thờ', no: 10, t: 'TRÀ CHANH', s: 'Nhà Thờ', pal: ['#f4e04d', '#2b2b2b'] },
  { street: 'Nhà Thờ', no: 22, t: 'THE RUNNING BEAN', pal: ['#2a2420', '#f0e0c0'] },
  { street: 'Nhà Thờ', no: 27, t: 'CỘNG CÀ PHÊ', pal: ['#3d4a2c', '#e8dcb8'] },
  { street: 'Bà Triệu', no: 2, t: 'KALINA CAFÉ', pal: ['#f4efe6', '#7b3f00'] },
  { street: 'Đinh Lễ', no: 3, t: 'NHÀ SÁCH LÂM', pal: ['#1f3a68', '#ffffff'] },
  { street: 'Đinh Lễ', no: 5, t: 'NHÀ SÁCH MÃO', s: 'Ngõ 5 Đinh Lễ', pal: ['#8c1b1b', '#fff3d6'] },
  { street: 'Đinh Lễ', no: 17, t: 'NHÀ SÁCH TÂN VIỆT', pal: ['#0f5132', '#ffffff'] },
  { street: 'Đinh Lễ', no: 19, t: 'VINTAGE 1976 CAFE', pal: ['#3b2a1a', '#e9d3a3'] },
  { street: 'Lò Sũ', no: 75, t: 'BÚN ỐC', s: 'Lò Sũ', pal: WOOD },
];
NAMED.forEach(n => { n.slot = SIGNS.length; SIGNS.push(n); });
// upper-floor façade photos (Wikimedia Commons, see assets/facades/CREDITS.md); aspect = height / width
export const FACADES = [
  { name: 'trangtien-16', street: 'Tràng Tiền', no: 16, aspect: 1.188, t: 'PHÒNG TRANH', s: 'Tranh sơn dầu · Sơn mài', pal: ['#2a2a2a', '#f3e6c4'] },
  { name: 'trangtien-14', street: 'Tràng Tiền', no: 14, aspect: 1.172, t: 'PHÚ HƯNG', s: 'Tailor · Chuyên complet – vest', pal: ['#3a1410', '#f1dcc0'] },
  { name: 'hanggai-a', street: 'Hàng Gai', no: 20, aspect: 1.859, t: 'LỤA TƠ TẰM', s: 'Silk · Hàng Gai', pal: ['#4a2a16', '#f0c45a'] },
  { name: 'hanggai-b', street: 'Hàng Gai', no: 22, aspect: 1.672, t: 'THỜI TRANG', s: 'Áo dài · Khăn lụa', pal: ['#0f3d5c', '#ffffff'] },
  { name: 'hangdao-a', ext: 'webp', top: 0.07, street: 'Hàng Đào', no: 35, aspect: 0.562, w: 6.2, t: 'CAO VƯỢNG', s: 'Thời trang · Bán buôn', pal: ['#4a2a16', '#f0c45a'] },
  { name: 'lethaito-6', ext: 'webp', top: 0.0, street: 'Lê Thái Tổ', no: 6, aspect: 0.688, t: 'PIZZA – PASTA', s: 'Coffee · Restaurant', pal: ['#1d4d2a', '#f4ead0'] },
  { name: 'hangkhay-a', ext: 'webp', top: 0.07, street: 'Hàng Khay', no: 21, aspect: 1.156, t: 'NHÀ THUỐC', s: 'Dược phẩm · Thiết bị y tế', pal: ['#0d47a1', '#ffffff'] },
  { name: 'hangkhay-b', ext: 'webp', top: 0.22, street: 'Hàng Khay', no: 39, aspect: 1.531, t: 'LỤA – QUÀ LƯU NIỆM', s: 'Silk · Souvenir', pal: ['#4a2a16', '#f0c45a'] },
  // the row on the north edge of Quảng trường Đông Kinh Nghĩa Thục (one photo, left to right)
  { name: 'dkq-1', ext: 'webp', top: 0.21, square: 1, aspect: 1.35, w: 5.4, t: 'CỘNG CÀ PHÊ', s: '116 Cầu Gỗ', pal: ['#3d4a2c', '#e8dcb8'] },
  { name: 'dkq-2', square: 2, aspect: 2.5, w: 3.4, t: 'TIỆM BÁNH', pal: ['#f5efe2', '#7a2a1a'] },
  { name: 'dkq-3', square: 3, aspect: 2.042, w: 4.4, t: 'TRÀ SỮA – BÁNH KEM', pal: ['#7a1420', '#ffffff'] },
  { name: 'dkq-4', ext: 'webp', top: 0.11, square: 4, aspect: 1.625, w: 5.6, t: 'NGÂN HÀNG', pal: ['#004d40', '#ffffff'] },
  { name: 'dkq-5', ext: 'webp', top: 0.14, square: 5, aspect: 1.547, w: 6.4, t: 'SPA', s: 'Massage · Gội đầu', pal: ['#b71c1c', '#ffffff'] },
];
FACADES.forEach(f => { f.slot = SIGNS.length; SIGNS.push(f); });
export function makeFacadeMats(M) {
  const loader = new THREE.TextureLoader();
  for (const f of FACADES) {
    const tex = loader.load('assets/facades/' + f.name + '.' + (f.ext || 'jpg'));
    tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    // webp ones have the sky keyed out: cut it with alphaTest so the roofline shows real sky behind
    M['photo_' + f.name] = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85, vertexColors: true, alphaTest: f.ext ? 0.5 : 0, side: THREE.DoubleSide });
  }
}
export const ATLAS = { cols: 4, rows: 32, cw: 512, ch: 128 };
if (SIGNS.length > ATLAS.cols * ATLAS.rows) console.warn('sign atlas full', SIGNS.length);

export function makeSignAtlas(M) {
  const { cols, rows, cw, ch } = ATLAS;
  const palette = [['#b71c1c', '#ffe9a8'], ['#0d47a1', '#ffffff'], ['#f9e79f', '#8b1a1a'], ['#1b5e20', '#fff7d0'], ['#fafafa', '#c62828'], ['#212121', '#ffd54f'], ['#e65100', '#ffffff'], ['#fff3e0', '#1a237e']];
  const tex = canvasTex(cols * cw, rows * ch, (c) => {
    SIGNS.forEach((t, i) => {
      const x = (i % cols) * cw, y = Math.floor(i / cols) * ch; const [bg, fg] = t.pal || palette[i % palette.length];
      c.fillStyle = bg; c.fillRect(x, y, cw, ch);
      c.strokeStyle = fg; c.lineWidth = 4; c.strokeRect(x + 8, y + 8, cw - 16, ch - 16);
      c.fillStyle = fg; c.textAlign = 'center'; c.textBaseline = 'middle';
      let fs = t.s ? 50 : 60; const font = (f) => `bold ${f}px "Noto Sans", "DejaVu Sans", sans-serif`; c.font = font(fs);
      while (c.measureText(t.t).width > cw - 50 && fs > 18) { fs -= 2; c.font = font(fs); }
      // capitals carry stacked diacritics above them, so sit the line a little low
      c.fillText(t.t, x + cw / 2, y + ch / 2 + (t.s ? -6 : 5));
      if (t.s) { c.font = '24px "Noto Sans", sans-serif'; c.fillText(t.s, x + cw / 2, y + ch / 2 + 34); }
    });
  }, { repeat: false });
  tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
  M.sign = new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: 0, roughness: 0.6, vertexColors: true });
  M.sign.userData.noShadow = true;
  return ATLAS;
}
// plane facing +z with uv mapped to atlas slot
export function signGeo(slot, w, h) {
  const { cols, rows } = ATLAS; const col = slot % cols, row = Math.floor(slot / cols);
  const g = new THREE.PlaneGeometry(w, h); const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (col + 0.01 + uv.getX(i) * 0.98) / cols, 1 - (row + 1) / rows + (0.01 + uv.getY(i) * 0.98) / rows);
  return g;
}
