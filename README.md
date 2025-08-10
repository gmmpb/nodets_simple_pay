# simplepay-node

Node.js SDK for SimplePay.hu payment API

## Features

- Start, finish, refund, and query payments
- Card management
- IPN processing
- TypeScript support

## Installation

```sh
npm install simplepay-node
```

## Usage

```ts
import { Simplepay } from "simplepay-node";

const simplepay = new Simplepay(
  "MERCHANT_ID",
  "SECRET_KEY",
  "https://yourdomain.com/back",
  true // sandbox mode
);

// Start a payment
const result = await simplepay.start(
  "ORDER_REF",
  "HUF",
  "customer@example.com",
  "HU",
  ["CARD"],
  {},
  "1000",
  []
);
console.log(result);
```

## API

See [src/index.ts](src/index.ts) for all available methods and parameters.

## Development

```sh
npm install
npm run build
```

## Publishing

1. Update your GitHub username in `package.json`.
2. Commit and push to a public GitHub repo.
3. Run `npm publish`.

## License

MIT
