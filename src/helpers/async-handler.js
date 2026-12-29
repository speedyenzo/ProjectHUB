const AsyncHandler = (ServerRequest) => {
  return (req, res, next) => {
    Promise
      .resolve(ServerRequest(req, res, next))
      .catch((err) => next(err))
  }
};

module.exports = AsyncHandler;