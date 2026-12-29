const mongoose = require("mongoose");

const connectDB = async () => {
  try {
    await mongoose.connect(process.env.URI);
    console.log("success : connected to DataBase");
  } catch (err) {
    console.log("fatal : Failed to connect to DataBase", err);
    process.exit(1);
  }
};

module.exports = connectDB;
