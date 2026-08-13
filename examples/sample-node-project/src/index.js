import express from 'express';

const app = express();

app.get('/health', (_req, res) => {
  res.json({ status: 'ok' });
});

const port = process.env.PORT ?? 3000;
app.listen(port, () => {
  console.log(`Sample app listening on port ${port}`);
});

export default app;
