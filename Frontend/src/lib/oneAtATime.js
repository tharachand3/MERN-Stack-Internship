// While a piece of work is running, everybody who asks for it gets the same one.
export const oneAtATime = () => {
  let running = null;
  return (work) => {
    running ??= work().finally(() => {
      running = null;
    });
    return running;
  };
};
