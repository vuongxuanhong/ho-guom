import * as THREE from 'three';
import { canvasTex } from './util.js?v=bcc5e077';

// sign texts; slot index = position in list
export const SIGNS = [
  { t: 'BƯU ĐIỆN HÀ NỘI', pal: ['#f4efe2', '#9a1b1b'] },
  { t: 'HÀ NỘI – NGÀN NĂM VĂN HIẾN', pal: ['#b71c1c', '#ffe082'] },
  { t: 'PHỞ BÒ GIA TRUYỀN', s: 'Tái · Chín · Nạm · Gầu' },
  { t: 'BÚN CHẢ HÀNG MÀNH' }, { t: 'CÀ PHÊ TRỨNG', s: 'Cafe · Giảng' }, { t: 'KEM TRÀNG TIỀN', pal: ['#0d47a1', '#ffffff'] },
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
export const ATLAS = { cols: 4, rows: 16, cw: 512, ch: 128 };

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
