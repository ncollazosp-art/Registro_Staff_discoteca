const express = require('express');
const dns = require('dns');
const { MongoClient } = require('mongodb');
const { Int32 } = require('bson');

if (process.env.MONGODB_DNS_SERVERS) {
    dns.setServers(process.env.MONGODB_DNS_SERVERS.split(',').map((s) => s.trim()).filter(Boolean));
} else {
    dns.setServers(['1.1.1.1', '8.8.8.8']);
}

const app = express();
const port = process.env.PORT || 3000;

const mongoUri =
    process.env.MONGODB_URI ||
    'mongodb://localhost:27017,localhost:27018,localhost:27019/?replicaSet=RP';

const dbName = process.env.MONGODB_DB || 'prueba';

const client = new MongoClient(mongoUri, {
    retryWrites: true,
    w: 'majority',
    readPreference: 'primary',
    serverSelectionTimeoutMS: 15000,
});

app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static('.'));

async function connectDB() {
    try {
        await client.connect();
        await client.db('admin').command({ ping: 1 });
        console.log('Conectado a MongoDB:', mongoUri.replace(/:[^:@/]+@/, ':****@'));
        return true;
    } catch (err) {
        console.error('Error conectando a MongoDB:', err.message);
        if (mongoUri.startsWith('mongodb+srv://')) {
            console.error(
                'Tu red esta bloqueando la resolucion SRV de Atlas. Usa una URI mongodb://host:puerto o Mongo local.'
            );
        } else {
            console.error('Define MONGODB_URI o inicia MongoDB local en mongodb://127.0.0.1:27017');
        }
        return false;
    }
}

// Diagnóstico rápido: confirma a qué Mongo está conectado el server
app.get('/api/debug', async (req, res) => {
    try {
        const db = client.db(dbName);
        const usuarios = db.collection('usuarios');
        const count = await usuarios.countDocuments();
        res.json({
            ok: true,
            mongoUri: mongoUri.replace(/:[^:@/]+@/, ':****@'),
            dbName,
            usuariosCount: count,
        });
    } catch (err) {
        res.status(503).json({ ok: false, error: err.message });
    }
});

// Ruta para servir el formulario
app.get('/', (req, res) => {
    res.sendFile(__dirname + '/index.html');
});

// Ruta para manejar el envío del formulario
app.post('/submit', async (req, res) => {
    try {
        const db = client.db(dbName);
        const usuarios = db.collection('usuarios');

        const edadNum = parseInt(req.body.edad, 10);
        if (Number.isNaN(edadNum) || edadNum < 0) {
            return res.status(400).send('Edad inválida');
        }

        const nuevoUsuario = {
            nombre: String(req.body.nombre).trim(),
            email: String(req.body.email).trim(),
            edad: new Int32(edadNum),
        };

        const result = await usuarios.insertOne(nuevoUsuario);
        console.log('Usuario insertado:', result.insertedId);

        res.send('Registro completado.');
    } catch (err) {
        console.error('Error insertando usuario:', err);
        res.status(500).send('Error registrando usuario');
    }
});

// Ruta para ver todos los usuarios
app.get('/usuarios', async (req, res) => {
    try {
        const db = client.db(dbName);
        const usuarios = db.collection('usuarios');

        const listaUsuarios = await usuarios.find({}).toArray();
        res.json(listaUsuarios);
    } catch (err) {
        console.error('Error obteniendo usuarios:', err);
        res.status(500).send('Error obteniendo usuarios');
    }
});

async function startServer() {
    const connected = await connectDB();
    if (!connected) {
        console.error('No se pudo iniciar el servidor por error de conexion a MongoDB.');
        process.exit(1);
    }

    app.listen(port, () => {
        console.log(`Servidor corriendo en http://localhost:${port}`);
    });
}

startServer();