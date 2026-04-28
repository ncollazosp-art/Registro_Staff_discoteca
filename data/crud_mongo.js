const { MongoClient, ObjectId } = require('mongodb');

const url = 'mongodb://localhost:27017,localhost:27018,localhost:27019/?replicaSet=RP';
const client = new MongoClient(url);

const dbName = 'MongoP';

async function main() {
    try {
        console.log("Iniciando...");

        await client.connect();
        console.log('Conectado exitosamente al servidor');

        const db = client.db(dbName);
        const usuarios = db.collection('usuarios');

        // INSERT
        const nuevoUsuario = {
            nombre: "maria",
            email: "m@uni.co",
            edad: 20
        };

        const insertResult = await usuarios.insertOne(nuevoUsuario);
        console.log('Usuario creado con éxito:', insertResult.insertedId);

        // FIND
        const listaUsuarios = await usuarios.find({}).toArray();
        console.log('Lista usuarios:', listaUsuarios);

        // UPDATE
        await usuarios.updateOne(
            { _id: insertResult.insertedId },
            { $set: { edad: 21 } }
        );
        console.log('Documento actualizado');

        // DELETE
        await usuarios.deleteOne({ _id: insertResult.insertedId });
        console.log('Documento eliminado');

    } catch (err) {
        console.log('Error:', err);
    } finally {
        await client.close();
    }
}


main();