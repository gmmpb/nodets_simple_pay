import * as crypto from "crypto";
import ordereduuid from "ordered-uuid";
import moment from "moment";

// Constants for API URLs and SDK version
const apiUrlSandbox = "https://sandbox.simplepay.hu/payment/v2";
const apiUrlProduction = "https://secure.simplepay.hu/payment/v2";
const SdkVersion = "SimplePayV2.1_NodeJS";

// Interface for the message object
interface Message {
  orderRef: string;
  currency: string;
  customerEmail: string;
  language: string;
  methods: string[];
  total: string;
  timeout?: string;
  url: string;
  invoice?: any;
  items: any[];
  shippingCost: string;
  discount: string;
  customer: string;
  twoStep: boolean;
  cardSecret?: any;
  recurring?: any;
  type?: string;
  browser?: any;
  token?: string;
  threeDSReqAuthMethod?: string;
  transactionId?: string;
  originalTotal?: string;
  approveTotal?: string;
  refundTotal?: string;
  detailed?: boolean;
  refunds?: boolean;
  orderRefs?: string[];
  transactionIds?: string[];
  cardId?: string;
  history?: boolean;
}

// Class for SimplePay
class Simplepay {
  private apiUrl: string;

  constructor(
    private merchantID: string,
    private secretKey: string,
    private backUrl: string,
    private sandbox: boolean = true
  ) {
    this.apiUrl = sandbox ? apiUrlSandbox : apiUrlProduction;
  }

  // Method to form response from API
  private async formResponse(response: Response) {
    let dataRaw = await response.text();
    try {
      let data: any = JSON.parse(dataRaw);
      let signature = response.headers.get("signature");
      if (!this.checkSignature(dataRaw, signature, this.secretKey))
        return {
          success: false,
          code: 400,
          message: "Invalid signature from simplePay!",
        };
      let result: any = {};
      switch (response.status) {
        case 200: // GET SUCCESSFUL
        case 201: // POST SUCCESSFUL
        case 204: // DELETE SUCCESSFUL
          result.success = true;
          result.data = data;
          break;
        default:
          // ANY OTHER RESPONSE IS ERROR
          result.success = false;
          result.code = response.status;
          result.message =
            data.error != null
              ? data.error
              : data.errors != null
              ? data.errors
              : {};
      }
      return result;
    } catch (e) {
      console.log(e, { dataRaw });
      return {
        success: false,
        code: 400,
        message: "Invalid response",
      };
    }
  }

  // Method to check signature
  private checkSignature(
    sourceString: string,
    signature: string | null,
    key: string
  ) {
    let hash = this.generateHmacHash(sourceString, key);
    return hash === signature;
  }

  // Method to generate HMAC hash
  private generateHmacHash(sourceString: string, key: string) {
    let hmac = crypto.createHmac("sha384", key);
    let hash = hmac.update(sourceString, "utf-8").digest("base64");
    return hash;
  }

  // Method to post data to API
  private async postData(message: Message, postFix: string) {
    console.log(
      "######### SIMPLEPAY REQUEST - ",
      postFix,
      JSON.stringify(message, null, 2)
    );
    let salt = ordereduuid.generate();
    let messageBase = {
      salt: salt,
      merchant: this.merchantID,
      sdkVersion: SdkVersion,
    };
    let body = { ...messageBase, ...message };
    let bodyStr = JSON.stringify(body);
    let signature = this.generateHmacHash(JSON.stringify(body), this.secretKey);
    let response = await fetch(this.apiUrl + postFix, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        accept: "application/json",
        Signature: signature,
      },
      body: bodyStr,
    });
    let result = await this.formResponse(response);
    console.log("RESPONSE:", JSON.stringify(result, null, 2));
    console.log("######### END SIMPLEPAY REQUEST - ", postFix);
    return result;
  }

  // Method to initiate payment
  async start(
    orderRef: string,
    currency: string,
    customerEmail: string,
    language: string,
    methods: string[],
    invoice: any,
    total: string,
    items: any[],
    shippingCost = "0",
    discount = "0",
    customerName = "",
    twoStep = false,
    cardSecret: any = null,
    recurring: any = null,
    timeout = 20
  ) {
    const message: Message = {
      orderRef: orderRef,
      currency: currency.toUpperCase(),
      customerEmail: customerEmail,
      language: language.toUpperCase(),
      methods: methods,
      total: total,
      timeout: moment().add(timeout, "minutes").format(),
      url: this.backUrl,
      invoice: invoice,
      items: items,
      shippingCost: shippingCost,
      discount: discount,
      customer: customerName,
      twoStep: twoStep,
      cardSecret: cardSecret,
      recurring: recurring,
    };
    return await this.postData(message, "/start");
  }

  async do(
    orderRef: string,
    currency: string,
    customerEmail: string,
    language: string,
    methods: string[],
    invoice: any,
    total: string,
    items: any[],
    shippingCost = "0",
    discount = "0",
    customerName = "",
    twoStep = false,
    cardSecret: any = null,
    cardId: any = null,
    browser: any = null
  ) {
    const message: Message = {
      orderRef: orderRef,
      currency: currency.toUpperCase(),
      customerEmail: customerEmail,
      language: language.toUpperCase(),
      methods: methods,
      total: total,
      url: this.backUrl,
      invoice: invoice,
      items: items,
      shippingCost: shippingCost,
      discount: discount,
      customer: customerName,
      twoStep: twoStep,
      cardSecret: cardSecret,
      cardId: cardId,
      type: "CIT",
      browser: browser,
    };
    return await this.postData(message, "/do");
  }

  // Method to perform recurring payment
  async dorecurring(
    orderRef: string,
    currency: string,
    customerEmail: string,
    language: string,
    methods: string[],
    invoice: any,
    total: string,
    items: any[],
    shippingCost = "0",
    discount = "0",
    customerName = "",
    twoStep = false,
    token = "",
    browser: any = null
  ) {
    const message: Message = {
      orderRef: orderRef,
      currency: currency.toUpperCase(),
      customerEmail: customerEmail,
      language: language.toUpperCase(),
      methods: methods,
      total: total,
      url: this.backUrl,
      invoice: invoice,
      items: items,
      shippingCost: shippingCost,
      discount: discount,
      customer: customerName,
      twoStep: twoStep,
      browser: browser,
      type: "MIT",
      token: token,
      threeDSReqAuthMethod: "02",
    };
    return await this.postData(message, "/dorecurring");
  }

  // Method to finish payment
  async finish(
    orderRef: string,
    transactionId: string,
    originalTotal: string,
    approveTotal: string,
    currency = "HUF"
  ) {
    const message: Message = {
      orderRef: orderRef,
      transactionId: transactionId,
      currency: currency.toUpperCase(),
      originalTotal: originalTotal,
      approveTotal: approveTotal,
      customerEmail: "",
      language: "",
      methods: [],
      total: "",
      url: "",
      items: [],
      shippingCost: "",
      discount: "",
      customer: "",
      twoStep: false,
    };
    return await this.postData(message, "/finish");
  }

  // Method to refund payment
  async refund(
    orderRef: string,
    transactionId: string,
    refundTotal: string,
    currency = "HUF"
  ) {
    const message: Message = {
      orderRef: orderRef,
      transactionId: transactionId,
      currency: currency.toUpperCase(),
      refundTotal: refundTotal,
      customerEmail: "",
      language: "",
      methods: [],
      total: "",
      url: "",
      items: [],
      shippingCost: "",
      discount: "",
      customer: "",
      twoStep: false,
    };
    return await this.postData(message, "/refund");
  }

  // Method to query payment
  async query(
    orderRefs: string[],
    transactionIds: string[],
    detailed = false,
    refunds = false
  ) {
    const message: Message = {
      detailed: detailed,
      refunds: refunds,
      orderRefs: orderRefs,
      transactionIds: transactionIds,
      orderRef: "",
      currency: "",
      customerEmail: "",
      language: "",
      methods: [],
      total: "",
      url: "",
      items: [],
      shippingCost: "",
      discount: "",
      customer: "",
      twoStep: false,
    };
    return await this.postData(message, "/query");
  }

  // Method to query card
  async cardQuery(cardId: string, history = false) {
    const message: Message = {
      cardId: cardId,
      history: history,
      orderRef: "",
      currency: "",
      customerEmail: "",
      language: "",
      methods: [],
      total: "",
      url: "",
      items: [],
      shippingCost: "",
      discount: "",
      customer: "",
      twoStep: false,
    };
    return await this.postData(message, "/cardquery");
  }

  // Method to cancel card
  async cardCancel(cardId: string, history = false) {
    const message: Message = {
      cardId: cardId,
      orderRef: "",
      currency: "",
      customerEmail: "",
      language: "",
      methods: [],
      total: "",
      url: "",
      items: [],
      shippingCost: "",
      discount: "",
      customer: "",
      twoStep: false,
    };
    return await this.postData(message, "/cardcancel");
  }

  // Method to process IPN
  async processIpn(messageString: string, signature: string) {
    let res = this.checkSignature(messageString, signature, this.secretKey);
    if (!res) return null;
    try {
      let resData: object = JSON.parse(messageString) || {};
      const response = {
        ...resData,
        receiveDate: moment().format(),
      };
      console.log(response);
      return response;
    } catch (e) {
      console.error(e);
      return null;
    }
  }

  // Method to check signature
  check(sourceString: string, signature: string) {
    return this.checkSignature(sourceString, signature, this.secretKey);
  }

  // Method to generate signature
  generateSignature(sourceString: string) {
    return this.generateHmacHash(sourceString, this.secretKey);
  }
}

export { Simplepay };
