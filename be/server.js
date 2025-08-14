const express = require("express");
const mysql = require("mysql");
const cors = require("cors");
const bodyParser = require("body-parser");
const multer = require("multer");
const path = require("path");

// Konfigurasi upload
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, "uploads/"); // folder uploads di backend
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + path.extname(file.originalname));
  },
});
const upload = multer({ storage: storage });

const app = express();
app.use(cors());
app.use(bodyParser.json());

// Koneksi MySQL
const db = mysql.createConnection({
  host: "localhost",
  user: "root",      
  password: "",       
  database: "inventory_db", 
  port: 3306
});

db.connect((err) => {
  if (err) throw err;
  console.log("MySQL Connected...");
});

app.use("/uploads", express.static("uploads"));

app.post("/login", (req, res) => {
  const { username, password } = req.body;
  const sql = "SELECT * FROM tbl_user WHERE nama_user = ? AND password = ?";
  db.query(sql, [username, password], (err, results) => {
    if (err) return res.status(500).send(err);
    if (results.length > 0) {
      res.json({ success: true, user: results[0] });
    } else {
      res.json({ success: false, message: "Username atau password salah" });
    }
  });
});

app.listen(5000, () => {
  console.log("Server running on port 5000");
});

app.get("/kategori", (req, res) => {
  const sql = "SELECT * FROM tbl_kategori";
  db.query(sql, (err, results) => {
    if (err) return res.status(500).send(err);
    res.json(results);
  });
});

app.post("/kategori", (req, res) => {
  const { nama_kategori } = req.body;
  const sql = "INSERT INTO tbl_kategori (nama_kategori) VALUES (?)";
  db.query(sql, [nama_kategori], (err) => {
    if (err) return res.status(500).send(err);
    res.json({ success: true, message: "Kategori berhasil ditambahkan" });
  });
});

app.put("/kategori/:id", (req, res) => {
  const { id } = req.params;
  const { nama_kategori } = req.body;
  const sql = "UPDATE tbl_kategori SET nama_kategori = ? WHERE id_kategori = ?";
  db.query(sql, [nama_kategori, id], (err) => {
    if (err) return res.status(500).send(err);
    res.json({ success: true, message: "Kategori berhasil diupdate" });
  });
});

app.delete("/kategori/:id", (req, res) => {
  const { id } = req.params;
  const sql = "DELETE FROM tbl_kategori WHERE id_kategori = ?";
  db.query(sql, [id], (err) => {
    if (err) return res.status(500).send(err);
    res.json({ success: true, message: "Kategori berhasil dihapus" });
  });
});

app.get("/produk", (req, res) => {
  const sql = `
    SELECT p.*, k.nama_kategori
    FROM tbl_produk p
    JOIN tbl_kategori k ON p.id_kategori = k.id_kategori
  `;
  db.query(sql, (err, results) => {
    if (err) return res.status(500).send(err);
    res.json(results);
  });
});


app.post("/produk", upload.array("foto_produk", 3), (req, res) => {
  const { id_kategori, nama_produk, kode_produk } = req.body;

  if (!req.files || req.files.length < 3) {
    return res.status(400).json({ 
      success: false, 
      message: "Minimal 3 foto wajib diupload" 
    });
  }

  const foto = req.files.map(f => f.filename).join(",");
  const tgl_register = new Date();

  const sqlProduk = `
    INSERT INTO tbl_produk 
    (id_kategori, nama_produk, kode_produk, foto_produk, tgl_register) 
    VALUES (?, ?, ?, ?, ?)
  `;
  
  db.query(sqlProduk, [id_kategori, nama_produk, kode_produk, foto, tgl_register], (err) => {
    if (err) return res.status(500).send(err);
    res.json({ success: true, message: "Produk berhasil ditambahkan" });
  });
});


app.put("/produk/:id", upload.array("foto_produk", 3), (req, res) => {
  const { id } = req.params;
  const { id_kategori, nama_produk, kode_produk } = req.body;

  console.log("Update produk:", req.body, req.files);

  db.query("SELECT foto_produk FROM tbl_produk WHERE id_produk = ?", [id], (err, results) => {
    if (err) return res.status(500).send(err);
    if (!results.length) return res.status(404).json({ message: "Produk tidak ditemukan" });

    let fotoLama = results[0].foto_produk;

    let fotoBaru = fotoLama;
    if (req.files && req.files.length > 0) {
      fotoBaru = req.files.map(f => f.filename).join(",");
    }

    const sqlUpdate = `
      UPDATE tbl_produk
      SET id_kategori = ?, nama_produk = ?, kode_produk = ?, foto_produk = ?
      WHERE id_produk = ?
    `;
    db.query(sqlUpdate, [id_kategori, nama_produk, kode_produk, fotoBaru, id], (err2) => {
      if (err2) return res.status(500).send(err2);
      res.json({ success: true, message: "Produk berhasil diupdate" });
    });
  });
});


app.get('/stok', (req, res) => {
  const sql = `SELECT s.id_stok, p.nama_produk, s.jumlah_barang, s.tgl_update 
               FROM tbl_stok s 
               JOIN tbl_produk p ON s.id_produk = p.id_produk`;
  db.query(sql, (err, results) => {
    if (err) {
      console.error("Error fetch stok:", err);
      return res.status(500).json({ message: err.message });
    }
    res.json(results);
  });
});

app.get("/produk-dropdown", (req, res) => {
  const sql = `
    SELECT p.id_produk, p.nama_produk, k.nama_kategori
    FROM tbl_produk p
    JOIN tbl_kategori k ON p.id_kategori = k.id_kategori
    ORDER BY p.nama_produk
  `;
  db.query(sql, (err, results) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(results);
  });
});

app.post("/stok", (req, res) => {
  const { id_produk, jumlah_barang } = req.body;
  if (!id_produk || !jumlah_barang) {
    return res.status(400).json({ error: "id_produk dan jumlah_barang wajib diisi" });
  }

  const cekProduk = "SELECT * FROM tbl_produk WHERE id_produk = ?";
  db.query(cekProduk, [id_produk], (err, results) => {
    if (err) return res.status(500).json({ error: err.message });
    if (results.length === 0) return res.status(400).json({ error: "Produk tidak ditemukan" });

    const sql = "INSERT INTO tbl_stok (id_produk, jumlah_barang, tgl_update) VALUES (?, ?, CURDATE())";
    db.query(sql, [id_produk, jumlah_barang], (err2) => {
      if (err2) return res.status(500).json({ error: err2.message });
      res.json({ message: "Stok berhasil ditambahkan" });
    });
  });
});

app.get("/produk-laporan", (req, res) => {
  const sql = `
    SELECT p.id_produk, p.nama_produk, k.nama_kategori, p.kode_produk,
           IFNULL(s.jumlah_barang, 0) AS jumlah_barang
    FROM tbl_produk p
    JOIN tbl_kategori k ON p.id_kategori = k.id_kategori
    LEFT JOIN tbl_stok s ON p.id_produk = s.id_produk
  `;
  db.query(sql, (err, results) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(results);
  });
});

