import React, { Component } from "react";
import { View, Platform, StyleSheet } from "react-native";
import { WebView } from "react-native-webview";
import Bus from "./Bus";
import {
  webviewTarget,
  webviewProperties,
  webviewMethods,
  constructors,
  WEBVIEW_TARGET,
} from "./webview-binders";
import CanvasRenderingContext2D from "./CanvasRenderingContext2D";
import html from "./index.html.js";
export { default as Image } from "./Image";
export { default as ImageData } from "./ImageData";
export { default as Path2D } from "./Path2D";
import "./CanvasGradient";

const stylesheet = StyleSheet.create({
  container: { overflow: "hidden", flex: 0 },
  webview: {
    overflow: "hidden",
    backgroundColor: "transparent",
    flex: 0,
    fontFamily: 'Alexandria, Inter, sans-serif',
  },
  webviewAndroid9: {
    overflow: "hidden",
    backgroundColor: "transparent",
    flex: 0,
    opacity: 0.99,
  },
});

@webviewTarget("canvas")
@webviewProperties({ width: 300, height: 150 })
@webviewMethods(["toDataURL"])
export default class Canvas extends Component {
  // Remove propTypes to avoid the validation error
  state = {
    isLoaded: false,
    webViewLoaded: false,
    fontsReady: false,
  };

  addMessageListener = (listener) => {
    this.listeners.push(listener);
    return () => this.removeMessageListener(listener);
  };

  removeMessageListener = (listener) => {
    this.listeners.splice(this.listeners.indexOf(listener), 1);
  };

  /**
   * in the mounting process this.webview can be set to null
   */
  webviewPostMessage = (message) => {
    if (this.webview) {
      this.webview.postMessage(JSON.stringify(message));
    }
  };

  bus = new Bus(this.webviewPostMessage);
  listeners = [];
  context2D = new CanvasRenderingContext2D(this);

  constructor() {
    super();
    this.bus.pause();
  }

  getContext = (contextType, contextAttributes) => {
    switch (contextType) {
      case "2d": {
        return this.context2D;
      }
    }
    return null;
  };

  postMessage = async (message) => {
    const { stack } = new Error();
    const { type, payload } = await this.bus.post({
      id: Math.random(),
      ...message,
    });
    switch (type) {
      case "error": {
        const error = new Error(payload.message);
        error.stack = stack;
        throw error;
      }
      case "json": {
        return payload;
      }
      case "blob": {
        return atob(payload);
      }
    }
  };

  handleMessage = (e) => {
    let data = JSON.parse(e.nativeEvent.data);
    switch (data.type) {
      case "log": {
        // eslint-disable-line no-console
        console.log(...data.payload);
        break;
      }
      case "error": {
        throw new Error(data.payload.message);
      }
      case "fonts-ready": {
        console.log('🎨 Received fonts-ready message:', data.payload);
        
        // Clear the polling interval
        if (this.fontCheckInterval) {
          clearInterval(this.fontCheckInterval);
          this.fontCheckInterval = null;
        }
        
        this.setState({ fontsReady: true });
        
        // Now resume the bus AND set Canvas as loaded - drawing can start
        this.bus.resume();
        this.setState({ isLoaded: true });
        console.log('🎨 Bus resumed and Canvas marked as loaded - ready for drawing');
        
        // Call the onFontsReady callback if provided
        if (this.props.onFontsReady) {
          this.props.onFontsReady();
        }
        break;
      }
      case "fonts-not-ready": {
        // Font not ready yet, keep polling
        console.log('🎨 Fonts not ready yet, continuing to poll...');
        break;
      }
      default: {
        if (data.payload) {
          const constructor = constructors[data.meta.constructor];
          if (constructor) {
            const { args, payload } = data;
            const object = constructor.constructLocally(this, ...args);
            Object.assign(object, payload, {
              [WEBVIEW_TARGET]: data.meta.target,
            });
            data = {
              ...data,
              payload: object,
            };
          }
          for (const listener of this.listeners) {
            listener(data.payload);
          }
        }
        this.bus.handle(data);
      }
    }
  };

  handleRef = (element) => {
    this.webview = element;
  };

  handleLoad = () => {
    this.setState({ isLoaded: true });
    this.bus.resume();
  }


  // Generate HTML with fonts injected BEFORE WebView loads
  getHtmlWithFonts = () => {
    let htmlContent = html;
    
    // If fonts are provided, inject them into the HTML
    if (this.props.fonts && this.props.fonts.length > 0) {
      const fontCSS = this.props.fonts.map(font => `
        @font-face {
          font-family: '${font.family}';
          src: url('${font.url}');
          font-weight: ${font.weight || 'normal'};
          font-style: ${font.style || 'normal'};
          font-display: swap;
        }
      `).join('\n');
      
      // Replace the placeholder or add fonts before </style>
      if (htmlContent.includes('FONT_URL_PLACEHOLDER')) {
        htmlContent = htmlContent.replace('FONT_URL_PLACEHOLDER', this.props.fonts[0].url);
      } else {
        // Add fonts before closing </style> tag
        htmlContent = htmlContent.replace('</style>', `\n      ${fontCSS}\n    </style>`);
      }
      
      console.log('🎨 HTML generated with fonts pre-injected BEFORE WebView load');
    }
    return htmlContent;
  };

  render() {
    const { width, height } = this;
    const { style, baseUrl = "", originWhitelist = ["*"] } = this.props;
    const { isLoaded } = this.state;
    if (Platform.OS === "android") {
      const isAndroid9 = Platform.Version >= 28;
      return (
        <View style={[stylesheet.container, { width, height }, style]}>
          <WebView
            ref={this.handleRef}
            style={[
              isAndroid9 ? stylesheet.webviewAndroid9 : stylesheet.webview,
              { height, width },
            ]}
            source={{ html: this.getHtmlWithFonts(), baseUrl }}
            originWhitelist={originWhitelist}
            onMessage={this.handleMessage}
            onLoad={this.handleLoad}
            overScrollMode="never"
            mixedContentMode="always"
            scalesPageToFit={false}
            javaScriptEnabled
            domStorageEnabled
            thirdPartyCookiesEnabled
            allowUniversalAccessFromFileURLs
          />
        </View>
      );
    }
    return (
      <View
        style={[
          stylesheet.container,
          { width, height, opacity: isLoaded ? 1 : 0 },
          style,
        ]}
      >
        <WebView
          ref={this.handleRef}
          style={[stylesheet.webview, { height, width }]}
          source={{ html: this.getHtmlWithFonts(), baseUrl }}
          originWhitelist={originWhitelist}
          onMessage={this.handleMessage}
          onLoad={this.handleLoad}
          scrollEnabled={false}
        />
      </View>
    );
  }
}
