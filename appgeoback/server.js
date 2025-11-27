require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const multer = require('multer');
const path = require('path');

const app = express();

app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));
app.use('/uploads', express.static('uploads'));

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/');
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + path.extname(file.originalname));
  }
});

const upload = multer({ storage });

const equipamentoSchema = new mongoose.Schema({
  titulo: {
    type: String,
    required: true
  },
  descricao: {
    type: String,
    required: true
  },
  local: {
    type: String,
    required: false
  },
  latitude: {
    type: Number,
    required: true
  },
  longitude: {
    type: Number,
    required: true
  },
  laboratorio: {
    type: String,
    required: true
  },
  foto: {
    type: String,
    required: false
  },
  dataHora: {
    type: Date,
    default: Date.now
  }
}, { timestamps: true });

const Equipamento = mongoose.model('Equipamento', equipamentoSchema);

const { MONGODB_URI } = process.env;
if (!MONGODB_URI) {
  console.warn('MONGODB_URI não definido no .env. O servidor iniciará, mas operações no banco podem falhar.');
} else {
  mongoose.connect(MONGODB_URI)
    .then(() => console.log('Conectado ao MongoDB Atlas'))
    .catch(err => console.error('Erro ao conectar ao MongoDB:', err));
}

process.on('unhandledRejection', (reason) => {
  console.error('Unhandled Rejection:', reason);
});
process.on('uncaughtException', (err) => {
  console.error('Uncaught Exception:', err);
});

app.get('/api/equipamentos', async (req, res) => {
  try {
    const equipamentos = await Equipamento.find().sort({ dataHora: -1 });
    res.json(equipamentos);
  } catch (error) {
    res.status(500).json({ error: 'Erro ao buscar equipamentos' });
  }
});

app.get('/api/equipamentos/:id', async (req, res) => {
  try {
    const equipamento = await Equipamento.findById(req.params.id);
    if (!equipamento) {
      return res.status(404).json({ error: 'Equipamento não encontrado' });
    }
    res.json(equipamento);
  } catch (error) {
    res.status(500).json({ error: 'Erro ao buscar equipamento' });
  }
});

app.post('/api/equipamentos', upload.single('foto'), async (req, res) => {
  try {
    const { titulo, descricao, local, latitude, longitude, laboratorio, dataHora } = req.body;

    const latNum = Number(latitude);
    const lonNum = Number(longitude);
    if (!titulo || !descricao || !laboratorio || Number.isNaN(latNum) || Number.isNaN(lonNum)) {
      return res.status(400).json({ error: 'Dados inválidos: título, descrição, laboratório, latitude e longitude são obrigatórios.' });
    }

    const novoEquipamento = new Equipamento({
      titulo,
      descricao,
      local: local || undefined,
      latitude: latNum,
      longitude: lonNum,
      laboratorio,
      foto: req.file ? `/uploads/${req.file.filename}` : null,
      dataHora: dataHora ? new Date(dataHora) : new Date()
    });

    await novoEquipamento.save();
    res.status(201).json(novoEquipamento);
  } catch (error) {
    console.error('Erro ao criar registro:', error);
    res.status(500).json({ error: 'Erro ao criar registro', details: error.message });
  }
});

app.put('/api/equipamentos/:id', upload.single('foto'), async (req, res) => {
  try {
    const { titulo, descricao, local, latitude, longitude, laboratorio, dataHora } = req.body;

    const latNum = Number(latitude);
    const lonNum = Number(longitude);
    const updateData = {
      titulo,
      descricao,
      local: local || undefined,
      latitude: Number.isNaN(latNum) ? undefined : latNum,
      longitude: Number.isNaN(lonNum) ? undefined : lonNum,
      laboratorio,
      dataHora: dataHora ? new Date(dataHora) : undefined
    };

    if (req.file) {
      updateData.foto = `/uploads/${req.file.filename}`;
    }

    const equipamento = await Equipamento.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true }
    );

    if (!equipamento) {
      return res.status(404).json({ error: 'Equipamento não encontrado' });
    }

    res.json(equipamento);
  } catch (error) {
    console.error('Erro ao atualizar equipamento:', error);
    res.status(500).json({ error: 'Erro ao atualizar equipamento', details: error.message });
  }
});

app.delete('/api/equipamentos/:id', async (req, res) => {
  try {
    const equipamento = await Equipamento.findByIdAndDelete(req.params.id);
    
    if (!equipamento) {
      return res.status(404).json({ error: 'Equipamento não encontrado' });
    }

    res.json({ message: 'Equipamento deletado com sucesso' });
  } catch (error) {
    res.status(500).json({ error: 'Erro ao deletar equipamento' });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Servidor rodando na porta ${PORT}`);
});
