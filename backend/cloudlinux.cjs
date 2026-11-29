// CloudLinux Passenger loads CommonJS startup files. Import the ESM NestJS
// entry point and invoke bootstrap explicitly because it is not process.argv[1].
import('./dist/main.js')
  .then(({ bootstrap }) => bootstrap())
  .catch((error) => {
    console.error('Failed to start the API application:', error);
    process.exit(1);
  });
