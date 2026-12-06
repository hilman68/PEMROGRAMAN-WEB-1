'use strict';

const el = id => document.getElementById(id);

const rupiah = angka => 
    'Rp ' + angka.toLocaleString('id-ID');

const produk = Array.isArray(window.DATA_PRODUK)
? window.DATA_PRODUK
: [];

let keranjang = {};

//membaca keranjang dari Local Stroage
try {
    const tersimpan = JSON.parse(
        localStorage.getItem('kasirKeranjang') || '{}'
    );

    if (tersimpan &&
        typeof tersimpan === 'object' &&
        !Array.isArray(tersimpan)) {
            for (const p of produk) {
                const jumlah = tersimpan[p.id];
                if (Number.isInteger(jumlah)&& jumlah > 0) {
                    keranjang[p.id] = Math.min(jumlah, p.stok);
                }
            }
        }
} catch (error) {
    console.warn('LocalStorage tidak tersedia:', error);
}

function simpan() {
    try {
        localStorage.setItem(
            'kasirKeranjang',
            JSON.stringify(keranjang)
        );
    } catch (error) {
        console.warn('Keranjang belum tersimpan:', error);
    }
}

function pesan(teks, jenis = '') {
    el('pesan').textContent = teks;
    el('pesan').className = 'pesan' + jenis;
}

//Memuat kategori dan daftar produk
function mulai() {
    const kategori = [
        ...new Set(produk.map(p => p.kategori))
    ];
    kategori.forEach(k => {
        el('kategori').add(new Option(k, k));
    });

    tampilProduk();
    tampilKeranjang();

    pesan(
        produk.length
        ? `${produk.length} produk berhasil dimuat.`
        : 'Data produk kosong. Periksa file data/produk.js',
        produk.length ? 'ok' : 'error'
    );

    console.log('Data produk:', produk);
}

//Menampilkan produk pada halaman 
function tampilProduk() {
    const kata = el('cari').value.toLowerCase().trim();
    const kategori = el('kategori').value;
    const daftar = el('daftarProduk');

    daftar.replaceChildren();

    const hasil = produk.filter(p => 
        p.nama.toLowerCase().includes(kata) && 
        (kategori === 'semua' || p.kategori === kategori)
    );

    if (!hasil.length) {
        daftar.textContent = 'Tidak ada produk yang sesuai.';
        return;
    }

    hasil.forEach(p => {
        const kartu = document.createElement('article');
        kartu.className = 'produk';
        // Membuat elemen gambar dari produk js
        const gambar = document.createElement('img');
        gambar.src = p.gambar;

        //Alternatif teks untuk SEO dan aksesibilitas
        gambar.alt = "Foto Produk " + p.nama;

        //Menambahkan calss untuk CSS
        gambar.className = "gambar-produk";

        //menggunakan lazy loading
        gambar.loading = "lazy";

            const judul = document.createElement('h3');
            judul.textContent = p.nama;

            const detail = document.createElement('p');
            detail.textContent = `${p.kategori} * Stok ${p.stok}`;
            
            const harga = document.createElement('p');
            harga.className = 'harga';
            harga.textContent = rupiah (p.harga);

            const tombol = document.createElement('button');
            tombol.textContent = 'Tambah ke Keranjang';

            tombol.disabled =
                (keranjang [p.id] || 0 ) >= p.stok;
            
            tombol.addEventListener('click', () => 
                ubahJumlah(p.id, 1));

            kartu.append(gambar,judul,detail,harga,tombol);
            daftar.append(kartu);
    });
}

//menambah dan mengurangi jumlah produk

function ubahJumlah(id, perubahan) {
    const barang = produk.find(p => p.id === id);

    if (!barang) return;

    const jumlah = (keranjang[id] || 0 ) + perubahan;

    if (jumlah > barang.stok) {
        pesan ('Stok tidak mencukupi.', 'error');
        return;
    }

    if (jumlah <= 0 ) {
        delete keranjang[id];
    } else {
        keranjang[id] = jumlah;
    }

    simpan();
    tampilProduk();
    tampilKeranjang();

}

// Menghitung seluruh transaksi 
function hitungTotal() {
    //pasang breakpoint dibagian ini
    const subtotal = produk.reduce(
        (jumlah, p) => jumlah + p.harga * (keranjang[p.id] || 0), 0
    );

    const jumlahBarang = Object.values(keranjang)
        .reduce((jumlah, qty) => jumlah + qty, 0 );

    const diskon = Math.min (50, Math.max(0, Number(el('diskon').value) || 0));

    const potongan = Math.round(
        subtotal * diskon / 100
    );

    const total = subtotal - potongan;
    const bayar = Number (el('bayar').value) || 0;
    
    el('jumlahBarang').textContent = jumlahBarang;
    el('subtotal').textContent = rupiah(subtotal);
    el('potongan').textContent = rupiah(potongan);
    el('total').textContent = rupiah (total);

    el('kembalian').textContent = rupiah(
        Math.max(0, bayar - total)
    );

    return { total, bayar, jumlahBarang };
}

// menampilkan isi keranjang
function tampilKeranjang() {
    const daftar = el('daftarKeranjang');
    daftar.replaceChildren();

    const dipilih = produk.filter(
        p => keranjang[p.id] >0
    );

    if (!dipilih.length) {
        daftar.textContent = "Keranjang masih kosong. ";
    }

    dipilih.forEach(p => {
        const baris = document.createElement('div');
        baris.className = 'item';

        const info = document.createElement('div');

        const nama = document.createElement('strong');
        nama.textContent = p.nama;

        const harga = document.createElement('small');
        harga.textContent = rupiah(
            p.harga * keranjang[p.id]
        );

        info.append(nama, harga);

        const kontrol = document.createElement('div');
        kontrol.className = 'qty';


        const kurang = document.createElement('button');
        kurang.textContent = '[-]';
        kurang.setAttribute('aria-label', 'Kurangi ' + p.nama);
        kurang.addEventListener('click', () => ubahJumlah(p.id, -1));

        const jumlah = document.createElement('span');
        jumlah.textContent = keranjang [p.id];


        const tambah = document.createElement('button');
        tambah.textContent = '+';
        tambah.disabled = keranjang[p.id] >= p.stok;
        tambah.addEventListener('click', () => ubahJumlah(p.id, 1));

        kontrol.append(kurang, jumlah, tambah);
        baris.append(info, kontrol);
        daftar.append(baris);


    });

    hitungTotal();
}

//Memproses Pembayaran

function bayar() {
    const hasil = hitungTotal();

    if(hasil.jumlahBarang === 0) {
        return pesan ('Keranjang masih kosong. ', 'error');
    }

    if (!el('bayar').value || 
    !Number.isFinite(hasil.bayar) || hasil.bayar < hasil.total) {
        return pesan(
            'Uang pembayaran tidak mencukupi. ',
            'error'
        );
    }

    const kembalian = hasil.bayar - hasil.total;
    alert (
        "PEMBAYARAN BERHASIL!\n\n" +
        "Total Pembayaran: " + rupiah(hasil.total) + "\n" +
        "Uang Dibayar: " + rupiah(hasil.bayar) + "\n" + 
        "Kembalian: " + rupiah(kembalian)
    );

    console.info('Pembayaran berhasil', {
        total: hasil.total,
        kembalian
    });

    keranjang = {};
    simpan();

    el('bayar').value = '';
    el('diskon').value = '0';

    tampilProduk();
    tampilKeranjang();

    pesan(
        'Transaksi berhasil! Kembalian: ' +
        rupiah(kembalian),
        'ok'
    );
}

// EVENT LISTENER

el('cari').addEventListener('input', tampilProduk);
el('kategori').addEventListener('change', tampilProduk
    
);

el('diskon').addEventListener(
    'input', hitungTotal 

);

el('bayar').addEventListener(
    'input', hitungTotal
);

el('prosesBayar').addEventListener(
    'click', bayar
);

el('kosongkan').addEventListener('click', () => {
    keranjang = {};
    simpan();
    tampilProduk();
    tampilKeranjang();
    pesan("Keranjang dikosongkan. ");
});

//menjalankan aplikasi

mulai();




