const WEBVIEW_TARGET = "@@WEBVIEW_TARGET";

const ID = () => Math.random().toString(32).slice(2);

const flattenObjectCopyValue = (flatObj, srcObj, key) => {
  const value = srcObj[key];
  if (typeof value === "function") {
    return;
  }
  if (typeof value === "object" && value instanceof Node) {
    return;
  }
  flatObj[key] = flattenObject(value);
};

const flattenObject = (object) => {
  if (typeof object !== "object" || object === null) {
    return object;
  }
  const flatObject = {};
  for (const key in object) {
    flattenObjectCopyValue(flatObject, object, key);
  }
  for (const key in Object.getOwnPropertyNames(object)) {
    flattenObjectCopyValue(flatObject, object, key);
  }
  return flatObject;
};

class AutoScaledCanvas {
  constructor(element) {
    this.element = element;

    // iOS compatibility check
    this.FontFace = window.FontFace || this.createFontFaceFallback();
    this.fontFaceSet = document.fonts || this.createFontFaceSetFallback();
    
    // Track loaded fonts for iOS
    this.loadedFonts = new Set();
  }

  // Fallback for iOS devices that don't support FontFace
  createFontFaceFallback() {
    return (family, source, descriptors = {}) => {
      // For iOS, inject CSS @font-face
      if (!this.loadedFonts.has(family)) {
        this.injectFontCSS(family, source, descriptors);
        this.loadedFonts.add(family);
      }
      
      return {
        family,
        source,
        descriptors,
        load: () => Promise.resolve(),
        status: 'loaded'
      };
    };
  }

  // Fallback for iOS devices that don't support FontFaceSet
  createFontFaceSetFallback() {
    return {
      add: (fontFace) => {
        // For iOS, the font is already loaded via CSS
        return Promise.resolve(fontFace);
      },
      load: (font, text = '') => Promise.resolve(),
      ready: Promise.resolve(),
      size: 0,
      status: 'loaded'
    };
  }

  // Inject CSS @font-face for iOS
  injectFontCSS(family, source, descriptors = {}) {
    console.log('🔍 Injecting CSS for font:', family);
    console.log('🔍 CSS source:', source);
    
    const style = document.createElement('style');
    const { weight = 'normal', style: fontStyle = 'normal' } = descriptors;
    
    const cssText = `
      @font-face {
        font-family: '${family}';
        src: ${source};
        font-weight: ${weight};
        font-style: ${fontStyle};
        font-display: swap;
      }
    `;
    
    console.log('🔍 CSS text:', cssText);
    
    style.textContent = cssText;
    document.head.appendChild(style);
    
    console.log('🔍 CSS style element added to head');
  }

  toDataURL(...args) {
    return this.element.toDataURL(...args);
  }

  autoScale() {
    if (this.savedHeight !== undefined) {
      this.element.height = this.savedHeight;
    }
    if (this.savedWidth !== undefined) {
      this.element.width = this.savedWidth;
    }
    window.autoScaleCanvas(this.element);
  }

  get width() {
    return this.element.width;
  }

  set width(value) {
    this.savedWidth = value;
    this.autoScale();
    return value;
  }

  get height() {
    return this.element.height;
  }

  set height(value) {
    this.savedHeight = value;
    this.autoScale();
    return value;
  }

  testWebView() {
    sendLog('🚀 testWebView called - WebView communication is working!');
    console.log('🚀 testWebView called - WebView communication is working!');
    return Promise.resolve('WebView test successful');
  }

  initFonts(fonts = []) {
    sendLog('🔍 initFonts called with:', fonts.length, 'fonts');
    
    return Promise
      .all(fonts.map(font => {
        sendLog('🔍 Loading font in initFonts:', font.name);
        return this.addFont(font);
      }))
      .then(() => {
        sendLog('🔍 All fonts loaded successfully in initFonts');
      })
      .catch((error) => {
        sendLog('🔍 Error in initFonts:', error);
        throw error;
      });
  }

  addFont(font) {
    sendLog('🔍 addFont called with:', JSON.stringify(font));
    
    const {
      name,
      link,
      options: {
        style = 'normal',
        weight = 500,
      } = {},
    } = font;
    
    sendLog('🔍 FontFace available:', !!window.FontFace);
    sendLog('🔍 document.fonts available:', !!document.fonts);
    
    return new Promise((resolve, reject) => {
      // Add a timeout to prevent hanging
      const timeout = setTimeout(() => {
        sendLog('🔍 Font loading timeout for:', name);
        reject(new Error(`Font loading timeout for ${name}`));
      }, 5000); // 5 second timeout
      
      // For iOS or when FontFace API is not available, use CSS injection
      if (!window.FontFace || !document.fonts) {
        sendLog('🔍 Using CSS injection fallback');
        try {
          this.injectFontCSS(name, `url(${link})`, {style, weight});
          this.loadedFonts.add(name);
          sendLog('🔍 CSS injection completed for:', name);
          
          // Wait a bit for the font to load, then resolve
          setTimeout(() => {
            sendLog('🔍 CSS injection resolved for:', name);
            clearTimeout(timeout);
            resolve();
          }, 100);
          return;
        } catch (error) {
          sendLog('🔍 CSS injection failed:', error.message);
          clearTimeout(timeout);
          reject(error);
          return;
        }
      }
      
      // For devices with FontFace API support
      try {
        console.log('🔍 Trying FontFace API');
        const fontFace = new window.FontFace(name, `url(${link})`, {style, weight});
        
        // Use the load() method which returns a promise
        fontFace.load().then(() => {
          console.log('🔍 FontFace loaded successfully');
          document.fonts.add(fontFace);
          clearTimeout(timeout);
          resolve();
        }).catch((error) => {
          console.log('🔍 FontFace failed, falling back to CSS:', error.message);
          // Fallback to CSS injection if FontFace loading fails
          this.injectFontCSS(name, `url(${link})`, {style, weight});
          this.loadedFonts.add(name);
          setTimeout(() => {
            clearTimeout(timeout);
            resolve();
          }, 100);
        });
      } catch (error) {
        console.log('🔍 FontFace constructor failed, using CSS fallback:', error.message);
        // Fallback to CSS injection
        this.injectFontCSS(name, `url(${link})`, {style, weight});
        this.loadedFonts.add(name);
        setTimeout(() => {
          clearTimeout(timeout);
          resolve();
        }, 100);
      }
    });
  }
}

const toMessage = (result) => {
  if (result instanceof Blob) {
    return {
      type: "blob",
      payload: btoa(result),
      meta: {},
    };
  }
  if (result instanceof Object) {
    if (!result[WEBVIEW_TARGET]) {
      const id = ID();
      result[WEBVIEW_TARGET] = id;
      targets[id] = result;
    }
    return {
      type: "json",
      payload: flattenObject(result),
      args: toArgs(flattenObject(result)),
      meta: {
        target: result[WEBVIEW_TARGET],
        constructor: result.__constructorName__ || result.constructor.name,
      },
    };
  }
  return {
    type: "json",
    payload: JSON.stringify(result),
    meta: {},
  };
};

/**
 * Gets the all the args required for creating the object.
 * Also converts typed arrays to normal arrays.
 *
 * For example with ImageData we need a Uint8ClampedArray,
 * but if we sent it as JSON it will be sent as an object
 * not an array. So we convert any typed arrays into arrays
 * first, they will be converted to Uint8ClampedArrays in
 * `webview-binders.js`.
 *
 */
const toArgs = result => Object
  .entries(result)
  .filter(([key, value]) => !(value === undefined || key === '@@WEBVIEW_TARGET'))
  .map(([, value]) => {
    if (typedArrays[value.constructor.name] !== undefined) {
      return Array.from(value);
    }

    return value;
  });

/**
 * Creates objects from args. If any argument have the object
 * which contains `className` it means we need to convert that
 * argument into an object.
 *
 * We need to do this because when we pass data between the WebView
 * and RN using JSON, it strips/removes the class data from the object.
 * So this will raise errors as the WebView will expect arguments to be
 * of a certain class.
 *
 * For example for ImageData we expect to receive
 * [{className: Uint8ClampedArray, classArgs: [Array(4)]}, 100, 100]
 * We need to convert the first parameter into an object first.
 *
 */
const createObjectsFromArgs = (args) => {
  for (let index = 0; index < args.length; index += 1) {
    const currentArg = args[index];
    if (currentArg && currentArg.className !== undefined) {
      const { className, classArgs } = currentArg;
      const object = new constructors[className](...classArgs);
      args[index] = object;
    }
  }
  return args;
};

const sendLog = (...args) => {
  try {
    const message = JSON.stringify({
      type: 'log',
      payload: args,
    });
    window.ReactNativeWebView.postMessage(message);
  } catch (error) {
    // Fallback to regular console.log if message passing fails
    console.log('[WebView Fallback]', ...args);
  }
};

const canvas = document.createElement('canvas');
const autoScaledCanvas = new AutoScaledCanvas(canvas);

// Test if logging works at all
console.log('🚀 WEBVIEW LOADED - Canvas created successfully');

// Also send as a message that will definitely get through
window.ReactNativeWebView.postMessage(JSON.stringify({
  type: 'log',
  payload: ['🚀 WEBVIEW LOADED - Canvas created successfully']
}));

const targets = {
  canvas: autoScaledCanvas,
  context2D: canvas.getContext("2d"),
};

const constructors = {
  Image,
  Path2D,
  CanvasGradient,
  ImageData,
  Uint8ClampedArray,
};

const typedArrays = {
  Uint8ClampedArray,
};

/**
 * In iOS 9 constructors doesn't have bind defined which fails
 * Babel object constructors utility function
 */
Image.bind =
  Image.bind ||
  function () {
    return Image;
  };

Path2D.bind =
  Path2D.bind ||
  function () {
    return Path2D;
  };

ImageData.bind =
  ImageData.bind ||
  function () {
    return ImageData;
  };

Uint8ClampedArray.bind =
  Uint8ClampedArray.bind ||
  function () {
    return Uint8ClampedArray;
  };

const populateRefs = (arg) => {
  if (arg && arg.__ref__) {
    return targets[arg.__ref__];
  }
  return arg;
};

document.body.appendChild(canvas);

/**
 * NOTE: Depending on the message type, the message sender will potentially get a callback via
 * window.ReactNativeWebView.postMessage(...).  The postMessage function causes Bus to resolve
 * a Promise to the caller.
 *
 * For example, ctx.fillRect(...) returns a Promise that is then resolved from the code below.
 *
 * 'set' is currently the exception - it doesn't resolve at all.
 * Therefore, Bus should not be saving message ids for 'set' messages.
 * See the function 'post' in Bus.js.
 */
function handleMessage({ id, type, payload }) {
  switch (type) {
    case "log": {
      // Handle log messages from WebView
      console.log(...payload);
      break;
    }
    case "exec": {
      const { target, method, args } = payload;
      const result = targets[target][method](...args.map(populateRefs));
      const message = toMessage(result);

      /**
       * In iOS 9 some classes name are not defined so we compare to
       * known constructors to find the name.
       */
      if (typeof result === "object" && !message.meta.constructor) {
        for (const constructorName in constructors) {
          if (result instanceof constructors[constructorName]) {
            message.meta.constructor = constructorName;
          }
        }
      }
      window.ReactNativeWebView.postMessage(JSON.stringify({ id, ...message }));
      break;
    }
    case "set": {
      const { target, key, value } = payload;
      targets[target][key] = populateRefs(value);
      break;
    }
    case "construct": {
      const { constructor, id: target, args = [] } = payload;
      const newArgs = createObjectsFromArgs(args);
      let object;
      try {
        object = new constructors[constructor](...newArgs);
      } catch (error) {
        throw new Error(
          `Error while constructing ${constructor} ${error.message}`,
        );
      }
      object.__constructorName__ = constructor;
      const message = toMessage({});
      targets[target] = object;
      window.ReactNativeWebView.postMessage(JSON.stringify({ id, ...message }));
      break;
    }
    case "listen": {
      const { types, target } = payload;
      for (const eventType of types) {
        targets[target].addEventListener(eventType, (e) => {
          const message = toMessage({
            type: "event",
            payload: {
              type: e.type,
              target: {
                ...flattenObject(targets[target]),
                [WEBVIEW_TARGET]: target,
              },
            },
          });
          window.ReactNativeWebView.postMessage(
            JSON.stringify({ id, ...message }),
          );
        });
      }
      break;
    }
  }
}

const handleError = (err, message) => {
  window.ReactNativeWebView.postMessage(
    JSON.stringify({
      id: message.id,
      type: "error",
      payload: {
        message: err.message,
        stack: err.stack,
      },
    }),
  );
  document.removeEventListener("message", handleIncomingMessage);
};

function handleIncomingMessage(e) {
  const data = JSON.parse(e.data);
  if (Array.isArray(data)) {
    for (const message of data) {
      try {
        handleMessage(message);
      } catch (err) {
        handleError(err, message);
      }
    }
  } else {
    try {
      handleMessage(data);
    } catch (err) {
      handleError(err, data);
    }
  }
}

// iOS
window.addEventListener("message", handleIncomingMessage);
// Android
document.addEventListener("message", handleIncomingMessage);
