import {
  CATALOG_2027_PACKAGES,
  CATALOG_2027_COMPONENTS,
  CATALOG_2027_MENU_OPTIONS,
  CATALOG_2027_JOGLO,
  CATALOG_2027_SNACK_BOX,
} from '../data/catalog2027Data';

let livePackages2027 = CATALOG_2027_PACKAGES;
let liveComponents2027 = CATALOG_2027_COMPONENTS;
let liveJoglo2027 = CATALOG_2027_JOGLO;

export function syncCatalog2027FromBackend({ packages, components, jogloMenus } = {}) {
  if (Array.isArray(packages) && packages.length > 0) {
    const fallbackByCode = new Map(CATALOG_2027_PACKAGES.map((p) => [p.code, p]));
    livePackages2027 = packages.map((p) => ({
      ...(fallbackByCode.get(p.code) || {}),
      ...p,
      image: p.image || fallbackByCode.get(p.code)?.image || null,
    }));
  }
  if (Array.isArray(components) && components.length > 0) {
    liveComponents2027 = components;
  }
  if (Array.isArray(jogloMenus) && jogloMenus.length > 0) {
    liveJoglo2027 = jogloMenus.map((j) => ({
      id: j.id,
      name: j.name,
      price: Number(j.price_per_portion ?? j.price ?? 0),
      unit: j.unit || 'per porsi',
      min_order: j.min_order ? Number(j.min_order) : null,
      image: j.image || j.image_url || null,
    }));
  }
}

export const BROCHURE_CONTACTS = {
  email: 'cateringreza48@gmail.com',
  waPrimaryDisplay: '0821-2580-081',
  waPrimaryUrl: 'https://wa.me/628212580081',
  waSecondaryDisplay: '0822-3135-3350',
  waSecondaryUrl: 'https://wa.me/6282231353350',
  kitchenAddress: 'Jl. Banyu Urip Lor IIIC No. 4, Surabaya',
  officeAddress: 'Jl. Simo Rukun IV/17, Surabaya',
};

export const BROCHURE_INCLUDES = [
  'Free Test Food',
  'Free Pramusaji',
  'Free Meja Tamu',
  'Free Meja Souvenir',
  'Free Dekorasi (Area FnB)',
  'Free VIP (Minimal pemesanan 300 pax)',
  'Free Transportasi (Surabaya, Sidoarjo, Gresik)',
];

export const BROCHURE_NOTES = [
  'Jika ada sumbangan menu dari luar dikenakan biaya cash sewa peralatan.',
  'Pembayaran harus lunas paling lambat H-7 sebelum hari H.',
  'Waktu pelayanan maksimal 4 jam dari waktu undangan (lebih dari itu dapat dikonsultasikan terlebih dahulu).',
];

export function getBrochureBonus(totalAmount, isBundle = false) {
  if (isBundle) return null;
  const total = Number(totalAmount || 0);
  if (total >= 50000000) {
    return {
      tier: 'Rp50 Juta',
      reward: '100 Lemon Tea + 100 Menu Joglo Rp12.000',
    };
  }
  if (total >= 30000000) {
    return {
      tier: 'Rp30 Juta',
      reward: '100 Lemon Tea + 100 Fruit Platter',
    };
  }
  return null;
}

export const PACKAGE_GROUP_TABS = [
  { key: 'Paket Prasmanan', label: 'Prasmanan' },
  { key: 'Paket Nasi Box', label: 'Nasi Box' },
  { key: 'Paket Menu Tradisional', label: 'Menu Tradisional' },
  { key: 'Tambahan', label: 'Tambahan' },
];

export function formatPackageUnit(unit) {
  if (!unit) return '';
  return unit.replace(/^per\s+/i, '/ ');
}

const PACKAGE_IMAGES_STORAGE_KEY = 'rc_catalog2027_package_images';

export function getPackageCoverImagesMap() {
  try {
    const raw = localStorage.getItem(PACKAGE_IMAGES_STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function setPackageCoverImage(code, dataUrl) {
  try {
    const map = getPackageCoverImagesMap();
    if (dataUrl) {
      map[code] = dataUrl;
    } else {
      delete map[code];
    }
    localStorage.setItem(PACKAGE_IMAGES_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage errors
  }
}

export function getPackageCoverImage(pkg) {
  if (!pkg) return null;
  const customMap = getPackageCoverImagesMap();
  return customMap[pkg.code] || pkg.image || null;
}

export function getPackageByCode(code) {
  const found = livePackages2027.find((p) => p.code === code) || null;
  if (!found) return null;
  return {
    ...found,
    image: getPackageCoverImage(found),
  };
}

export function getOptionsForComponent(comp) {
  if (!comp) return [];
  if (comp.component_type === 'PILIH_MENU') {
    const cats = comp.categories || [];
    return CATALOG_2027_MENU_OPTIONS.filter((m) => cats.includes(m.category)).map((m) => ({
      id: m.id,
      name: m.name,
      category: m.category,
      popular: m.popular,
    }));
  }
  if (comp.component_type === 'PILIH_DARI_DAFTAR') {
    return (comp.options || []).map((opt, idx) => ({
      id: `${comp.id}-opt-${idx}`,
      name: opt,
      category: comp.label,
      popular: idx === 0,
    }));
  }
  if (comp.component_type === 'PILIH_JOGLO') {
    return liveJoglo2027.filter((j) => j.price === comp.joglo_price_rp).map((j, idx) => ({
      id: `${comp.id}-${j.id}`,
      name: j.name,
      category: `Gubukan Rp${Number(j.price).toLocaleString('id-ID')}`,
      popular: idx < 2,
    }));
  }
  return [];
}

/**
 * Expand a package's components, including nested PAKET (e.g. Wedding Package -> Paket Ekonomis 1)
 * so Detail Paket and Susun Menu work uniformly for all 19 packages.
 */
export function getResolvedPackageStructure(packageCode) {
  const pkg = getPackageByCode(packageCode);
  if (!pkg) return null;

  const rawComponents = liveComponents2027.filter((c) => c.package_code === packageCode).sort(
    (a, b) => a.sort_order - b.sort_order
  );

  const selectableComponents = [];
  const fixedInclusions = [];
  let includedSubPackage = null;

  rawComponents.forEach((comp) => {
    if (comp.component_type === 'TETAP') {
      fixedInclusions.push(comp.qty_pax ? `${comp.label} (${comp.qty_pax} pax)` : comp.label);
      return;
    }

    if (comp.component_type === 'PAKET' && comp.ref_package_code) {
      const subPkg = getPackageByCode(comp.ref_package_code);
      includedSubPackage = {
        ...subPkg,
        qty_pax: comp.qty_pax || subPkg?.min_order || 150,
      };
      const subComps = liveComponents2027.filter(
        (sc) => sc.package_code === comp.ref_package_code
      ).sort((a, b) => a.sort_order - b.sort_order);

      subComps.forEach((sc) => {
        if (sc.component_type === 'TETAP') {
          fixedInclusions.push(sc.label);
        } else {
          const options = getOptionsForComponent(sc);
          selectableComponents.push({
            ...sc,
            id: `${comp.id}-${sc.id}`,
            optionsList: options,
          });
        }
      });
      return;
    }

    const options = getOptionsForComponent(comp);
    selectableComponents.push({
      ...comp,
      optionsList: options,
    });
  });

  // Summary categories shown on Catalog cards & Detail Paket
  const summaryLines = rawComponents
    .filter((c) => c.component_type !== 'TETAP')
    .map((c) => {
      if (c.component_type === 'PAKET') {
        return {
          label: `${c.label}${c.qty_pax ? ` (${c.qty_pax} pax)` : ''}`,
          countText: 'Termasuk',
        };
      }
      const opts = getOptionsForComponent(c);
      const cardLabel =
        c.component_type === 'PILIH_DARI_DAFTAR' && (c.options || []).length > 1
          ? c.options.join(' / ')
          : c.label;
      return {
        label: cardLabel,
        countText: opts.length > 0 ? `${opts.length} pilihan` : 'Sesuai paket',
      };
    });

  return {
    pkg,
    includedSubPackage,
    selectableComponents,
    fixedInclusions: [...new Set(fixedInclusions)],
    summaryLines,
  };
}

export function getServiceFacilitiesForPackage(pkg) {
  if (!pkg) return [];
  if (pkg.group_name === 'Paket Bundling') {
    return [
      'Hidangan prasmanan & pondokan gubokan lengkap sesuai kapasitas paket',
      'Dekorasi meja buffet & pondokan gubokan standar Reza Catering',
      'Peralatan saji lengkap (chafing dish, piring, sendok, garpu, gelas)',
      'Tim pramusaji & koordinator lapangan profesional selama acara berlangsung',
    ];
  }
  if (pkg.group_name === 'Paket Prasmanan') {
    return [
      'Peralatan prasmanan lengkap (pemanas rolltop, piring, sendok, garpu)',
      'Meja saji dan taplak meja standar rapi',
      'Tenaga pramusaji profesional selama acara berlangsung',
    ];
  }
  return [
    'Kemasan box higienis rapi siap dibagikan',
    'Sendok, tisu, dan label acara (sesuai permintaan)',
    'Pengiriman tepat waktu sesuai jadwal acara',
  ];
}

export {
  CATALOG_2027_PACKAGES,
  CATALOG_2027_JOGLO,
  CATALOG_2027_SNACK_BOX,
};
