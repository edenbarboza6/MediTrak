const express = require('express');
const db = require('../db.js');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const verificarToken = require('../middleware.js'); // Importamos el guardián

// Configuración de Multer para guardar imágenes
const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, 'uploads/'),
    filename: (req, file, cb) => {
        const uniqueName = Date.now() + '_medfoto' + path.extname(file.originalname);
        cb(null, uniqueName);
    }
});
const upload = multer({ storage: storage });

// --- Proteger TODAS las rutas de medicamentos ---
router.use(verificarToken);

// 1. Obtener TODOS los medicamentos DEL USUARIO LOGUEADO
router.get('/', (req, res) => {
    const userId = req.userId; // Obtenido del token
    const q = "SELECT *, DATE_ADD(ultima_toma, INTERVAL frecuencia_horas HOUR) AS proxima_dosis FROM medicamentos WHERE user_id = ? ORDER BY proxima_dosis ASC";
    
    db.query(q, [userId], (err, data) => {
        if (err) return res.status(500).json(err);
        return res.json(data);
    });
});

// 2. Agregar un nuevo medicamento PARA EL USUARIO LOGUEADO
router.post('/', upload.single('foto'), (req, res) => {
    const userId = req.userId;
    const { nombre, dosis, frecuencia_horas, primera_toma } = req.body;
    const ruta_foto_filename = req.file ? req.file.filename : null;

    const q = "INSERT INTO medicamentos (nombre, dosis, frecuencia_horas, primera_toma, ultima_toma, ruta_foto, user_id) VALUES (?, ?, ?, ?, ?, ?, ?)";
    const values = [
        nombre,
        dosis,
        frecuencia_horas,
        primera_toma,
        primera_toma, // La primera vez, ultima_toma = primera_toma
        ruta_foto_filename,
        userId
    ];

    db.query(q, values, (err, data) => {
        if (err) return res.status(500).json(err);
        return res.json({ message: "Medicamento agregado." });
    });
});

// 3. Tomar medicamento (Actualizar ultima_toma)
router.put('/tomar/:id', (req, res) => {
    const medId = req.params.id;
    const userId = req.userId;
    const ahora = new Date(); 

    const q = "UPDATE medicamentos SET ultima_toma = ? WHERE id = ? AND user_id = ?";
    
    db.query(q, [ahora, medId, userId], (err, data) => {
        if (err) return res.status(500).json(err);
        if (data.affectedRows === 0) {
            return res.status(404).json({ message: "Medicamento no encontrado o no te pertenece."});
        }
        return res.json({ message: "Medicamento tomado." });
    });
});

// 4. Eliminar medicamento
router.delete('/:id', (req, res) => {
    const medId = req.params.id;
    const userId = req.userId;

    const q = "DELETE FROM medicamentos WHERE id = ? AND user_id = ?";

    db.query(q, [medId, userId], (err, data) => {
        if(err) return res.status(500).json(err);
        if (data.affectedRows === 0) {
            return res.status(404).json({ message: "Medicamento no encontrado o no te pertenece."});
        }
        return res.json({ message: "Medicamento eliminado" });
    });
});

module.exports = router;