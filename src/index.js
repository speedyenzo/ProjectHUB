require("dotenv").config({
  path: "./.env",
});

const connectDB = require("./db/db.js");
const app = require("./app.js");

const port = process.env.PORT || 3000;

connectDB()
  .then(() => {
    app.listen(port, () => {
      console.log(`listening on http://localhost:${port}`);
    });
  })
  .catch((err) => {
    console.log("error while connecting to the database", err);
  });
