import { createAppServer } from "./app.js";

const port = Number(process.env.PORT) || 3000;
const server = createAppServer();

server.listen(port, "0.0.0.0", () => {
  console.log(`RYMUSIX is running at http://localhost:${port}`);
});

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => {
    server.close(() => process.exit(0));
  });
}
