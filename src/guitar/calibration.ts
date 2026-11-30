export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

/**
 * Senar model yang menyatu dengan bagian lain dalam satu mesh.
 * Buang setiap segitiga yang ketiga verteksnya ada di rentang
 * [firstVertex, firstVertex + vertexCount). Di file ini tidak ada segitiga campuran.
 * Kalau jumlah verteks mesh bukan meshVertexCount, file model sudah berubah:
 * jangan memfilter, ukur ulang dengan scripts/inspect-glb.mjs.
 */
export interface StringFilter {
  meshName: string;
  firstVertex: number;
  vertexCount: number;
  meshVertexCount: number;
}

export interface GuitarCalibration {
  modelUrl: string;
  /** Titik senar di nut: bass = senar 6 (StrIdx 0), treble = senar 1 (StrIdx 5). */
  nut: { bass: Vec3; treble: Vec3 };
  saddle: { bass: Vec3; treble: Vec3 };
  /** Jarak pusat kawat fret 1, 2, ... dari nut, diukur sepanjang sumbu leher. null = rumus tempered. */
  fretOffsets: readonly number[] | null;
  /** Normal papan fret, mengarah ke senar. */
  up: Vec3;
  /** Nama objek Three.js (sudah disanitasi GLTFLoader) yang seluruhnya senar. */
  hideMeshNames: readonly string[];
  stringsMerged: boolean;
  stringFilter: StringFilter | null;
  soundhole: { center: Vec3; radius: number };
  /**
   * Pusat tiang pasak tempat senar dililit, urut StrIdx (senar 6 → senar 1). Kepala gitar 3+3:
   * senar 6, 5, 4 di sisi bass (makin jauh dari nut), senar 3, 2, 1 di sisi treble (makin dekat ke nut).
   */
  posts: readonly [Vec3, Vec3, Vec3, Vec3, Vec3, Vec3];
}

// Diukur dari "DD Acoustic Guitar.glb" dengan scripts/inspect-glb.mjs dan pembacaan verteks.
// Semua koordinat ada di ruang scene GLB setelah transformasi node (node "Plane": skala 100,
// diputar; leher kira-kira ke +y, muka gitar condong ke +z). Detail: laporan Tugas 9.
//
// Senar model: senar 6, 5, 4, 3 (lilit, warna perunggu) adalah seluruh mesh
// "Plane_yellow strung_0". Senar 2 dan 1 (polos, abu-abu) menyatu dengan fret, nut,
// dan bagian logam lain di "Plane_Material.003_0", di verteks 1716..1811.
// GLTFLoader mengganti spasi dengan "_" dan membuang "." pada nama objek;
// nama asli glTF tersimpan di object.userData.name.
export const CALIBRATION: GuitarCalibration = {
  modelUrl: 'models/gitar.glb',
  nut: {
    bass: { x: 52.342, y: 760.046, z: -188.433 },
    treble: { x: 88.374, y: 753.962, z: -188.197 },
  },
  saddle: {
    bass: { x: -54.782, y: 194.315, z: 29.234 },
    treble: { x: 1.035, y: 184.89, z: 29.599 },
  },
  fretOffsets: [
    33.532, 66.662, 95.852, 124.142, 152.747, 178.022, 202.131, 224.581, 246.431, 266.411, 286.011,
    303.311, 321.101, 336.741, 352.551, 367.141, 380.961, 393.371, 405.591, 416.761, 426.441,
  ],
  up: { x: 0.05262, y: 0.34787, z: 0.93607 },
  hideMeshNames: ['Plane_yellow_strung_0'],
  stringsMerged: true,
  stringFilter: {
    meshName: 'Plane_Material003_0',
    firstVertex: 1716,
    vertexCount: 96,
    meshVertexCount: 2560,
  },
  soundhole: { center: { x: -5.602, y: 313.245, z: -30.887 }, radius: 44.968 },
  // Pusat enam gugus verteks besar "Plane_towers_0" (tiang pasak); gugus kecil di luarnya adalah kunci putar.
  posts: [
    { x: 56.3, y: 798.1, z: -222.1 },
    { x: 60.4, y: 831.3, z: -241.3 },
    { x: 64.1, y: 864.9, z: -261.1 },
    { x: 112.5, y: 856.7, z: -260.8 },
    { x: 104.8, y: 823.7, z: -241.0 },
    { x: 97.6, y: 791.1, z: -221.8 },
  ],
};
