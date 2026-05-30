const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const DATABASE_HASH = 'hash_database.json'; 
const FILE_YANG_DIUJI = 'namaMahasiswa.txt'; 


function hitungHashFile(pathFile) {
    return new Promise((resolve, reject) => {
        if (!fs.existsSync(pathFile)) {
            return reject(new Error(`File tidak ada/tidak ditemukan: ${pathFile}`));
        }

        const hashMd5 = crypto.createHash('md5');
        const hashSha256 = crypto.createHash('sha256');
        const stream = fs.createReadStream(pathFile);

        stream.on('data', (chunk) => {
            hashMd5.update(chunk);
            hashSha256.update(chunk);
        });

        stream.on('end', () => {
            resolve({
                md5: hashMd5.digest('hex'),
                sha256: hashSha256.digest('hex')
            });
        });

        stream.on('error', (err) => reject(err));
    });
}


async function jalankanPengecekan() {
    console.log(`=== Memeriksa File: ${FILE_YANG_DIUJI} ===\n`);
    
    try {
        const hashSekarang = await hitungHashFile(FILE_YANG_DIUJI);
        

        if (!fs.existsSync(DATABASE_HASH)) {
            const dataPenyimpanan = {
                namaFile: FILE_YANG_DIUJI,
                md5_asli: hashSekarang.md5,
                sha256_asli: hashSekarang.sha256,
                waktuDaftar: new Date().toLocaleString()
            };
            
            fs.writeFileSync(DATABASE_HASH, JSON.stringify(dataPenyimpanan, null, 2));
            
            console.log(` >>>> Hash asli berhasil didaftarkan ke dalam sistem!`);
            console.log(`MD5    : ${hashSekarang.md5}`);
            console.log(`SHA-256: ${hashSekarang.sha256}`);
            return;
        }


        const db = JSON.parse(fs.readFileSync(DATABASE_HASH, 'utf8'));
        
        console.log(`[HASIL CHECKSUM SEKARANG]`);
        console.log(`MD5    : ${hashSekarang.md5}`);
        console.log(`SHA-256: ${hashSekarang.sha256}\n`);
        
        console.log(`=== ANALISIS INTEGRITAS FILE ===`);
        
        if (hashSekarang.sha256 === db.sha256_asli) {
            console.log(`STATUS: AMAN DAN IDENTIK`);
            console.log(`Dokumen tdk dimodifikasi sejak didaftarkan pada ${db.waktuDaftar}.`);
        } else {
            console.log(`STATUS: PERINGATAN! FILE TELAH TERMODIFIKASI`);
            console.log(`Terdeteksi sebuah perubahan isi atau manipulasi pada file.`);
            console.log(`- Hash Asli (DB): ${db.sha256_asli}`);
            console.log(`- Hash Sekarang : ${hashSekarang.sha256}`);
        }

    } catch (error) {
        console.error(`Gagal melakukan pengecekan:`, error.message);
    }
}

jalankanPengecekan();