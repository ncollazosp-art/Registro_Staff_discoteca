const dns = require('dns');
const { MongoClient } = require('mongodb');

if (process.env.MONGODB_DNS_SERVERS) {
    dns.setServers(process.env.MONGODB_DNS_SERVERS.split(',').map((s) => s.trim()).filter(Boolean));
} else {
    dns.setServers(['1.1.1.1', '8.8.8.8']);
}


const url =
    process.env.MONGODB_URI ||
    'mongodb://localhost:27017,localhost:27018,localhost:27019/?replicaSet=RP';

const dbName = process.env.MONGODB_DB || 'prueba';

const client = new MongoClient(url, {
    retryWrites: true,
    serverSelectionTimeoutMS: 15000,
});


async function main(){
    try{
        await client.connect();
        console.log('Conectado exitosamente al servidor');
        const db = client.db(dbName);

        const collectionName = 'usuarios';
        const existing = await db.listCollections({ name: collectionName }).toArray();

        if (!existing.length) {
            await db.createCollection(collectionName, {
                validator: {
                    $jsonSchema: {
                        bsonType: 'object',
                        required: ['nombre', 'email', 'edad'],
                        properties: {
                            nombre: {
                                bsonType: 'string',
                                description: 'Debe ser el nombre del usuario'
                            },
                            email: {
                                bsonType: 'string',
                                pattern: '^.+@.+$',
                                description: 'Debe ser un email válido'
                            },
                            edad: {
                                bsonType: 'int',
                                minimum: 0,
                                description: 'Debe ser la edad del usuario'
                            }
                        }
                    }
                }
            });
            console.log('Colección usuarios creada con validación de campos.');
        } else {
            console.log('La colección usuarios ya existe.');
        }

    }catch(err){
        console.log('Error conectando a MongoDB:', err.message);
        if (url.startsWith('mongodb+srv://')) {
            console.log('La red actual parece bloquear DNS SRV de Atlas. Prueba una URI mongodb://host:puerto.');
        } else {
            console.log('Inicia MongoDB local o define MONGODB_URI con una instancia accesible.');
        }

    } finally{
        await client.close();
    }
}

main();