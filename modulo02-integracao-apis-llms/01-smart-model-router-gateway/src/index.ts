import { createServer } from "./server.ts";

const app = createServer()

await app.listen({ port: 3000, host: '0.0.0.0'})
app.log.info(`Server listening on http://localhost:3000`);

app.inject({
    method: 'POST',
    url: '/chat',
    body: { question: 'What is the capital of Brazil?' }
}).then((response) => {
    console.log('Response status code:', response.statusCode);
    console.log('Response body:', response.body);
})