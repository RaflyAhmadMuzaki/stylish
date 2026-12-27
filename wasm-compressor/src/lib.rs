use std::io::Cursor;
use image::codecs::bmp::BmpEncoder;
use image::codecs::ico::IcoEncoder;
use image::codecs::jpeg::JpegEncoder;
use image::codecs::png::{CompressionType, FilterType as PngFilter, PngEncoder};
use image::codecs::tiff::TiffEncoder;
use image::codecs::webp::WebPEncoder;
use image::imageops::FilterType;
use image::{DynamicImage, ImageEncoder, RgbaImage};
use js_sys::Uint8Array;
use ravif::{Encoder as AvifEncoder, Img};
use rgb::FromSlice;
use wasm_bindgen::prelude::*;

#[wasm_bindgen]
pub fn init_panic_hook() {
    console_error_panic_hook::set_once();
}

#[wasm_bindgen]
pub struct ProcessedImage {
    bytes: Vec<u8>,
    width: u32,
    height: u32,
    original_width: u32,
    original_height: u32,
    format: String,
}

#[wasm_bindgen]
impl ProcessedImage {
    #[wasm_bindgen(getter)]
    pub fn data(&self) -> Uint8Array {
        Uint8Array::from(self.bytes.as_slice())
    }

    #[wasm_bindgen(getter)]
    pub fn width(&self) -> u32 {
        self.width
    }

    #[wasm_bindgen(getter)]
    pub fn height(&self) -> u32 {
        self.height
    }

    #[wasm_bindgen(getter)]
    pub fn original_width(&self) -> u32 {
        self.original_width
    }

    #[wasm_bindgen(getter)]
    pub fn original_height(&self) -> u32 {
        self.original_height
    }

    #[wasm_bindgen(getter)]
    pub fn format(&self) -> String {
        self.format.clone()
    }
}

fn resize_if_needed(img: DynamicImage, max_width: u32, max_height: u32, target_format: &str) -> DynamicImage {
    let (w, h) = (img.width(), img.height());
    let mut limit_w = if max_width > 0 { max_width } else { u32::MAX };
    let mut limit_h = if max_height > 0 { max_height } else { u32::MAX };

    if target_format == "ico" {
        limit_w = limit_w.min(256);
        limit_h = limit_h.min(256);
    }

    if w <= limit_w && h <= limit_h {
        return img;
    }

    let ratio_w = limit_w as f64 / w as f64;
    let ratio_h = limit_h as f64 / h as f64;
    let scale = ratio_w.min(ratio_h);

    let new_w = ((w as f64) * scale).round().max(1.0) as u32;
    let new_h = ((h as f64) * scale).round().max(1.0) as u32;

    img.resize_exact(new_w, new_h, FilterType::Lanczos3)
}

fn encode_dynamic_image(
    img: &DynamicImage,
    target_format: &str,
    quality: u8,
) -> Result<Vec<u8>, JsValue> {
    let q = quality.clamp(1, 100);
    let mut buf: Vec<u8> = Vec::new();
    let fmt = target_format.to_lowercase();

    match fmt.as_str() {
        "jpg" | "jpeg" => {
            let rgb = img.to_rgb8();
            let encoder = JpegEncoder::new_with_quality(&mut buf, q);
            encoder
                .write_image(rgb.as_raw(), rgb.width(), rgb.height(), image::ExtendedColorType::Rgb8)
                .map_err(|e| JsValue::from_str(&format!("JPEG encode error: {e}")))?;
        }
        "png" => {
            let rgba = img.to_rgba8();
            let compression = if q >= 90 {
                CompressionType::Fast
            } else {
                CompressionType::Best
            };
            let encoder = PngEncoder::new_with_quality(&mut buf, compression, PngFilter::Adaptive);
            encoder
                .write_image(rgba.as_raw(), rgba.width(), rgba.height(), image::ExtendedColorType::Rgba8)
                .map_err(|e| JsValue::from_str(&format!("PNG encode error: {e}")))?;
        }
        "webp" => {
            let rgba = img.to_rgba8();
            let encoder = WebPEncoder::new_lossless(&mut buf);
            encoder
                .write_image(rgba.as_raw(), rgba.width(), rgba.height(), image::ExtendedColorType::Rgba8)
                .map_err(|e| JsValue::from_str(&format!("WebP encode error: {e}")))?;
        }
        "avif" => {
            let rgba = img.to_rgba8();
            let width = rgba.width() as usize;
            let height = rgba.height() as usize;
            let pixels = rgba.as_raw().as_rgba();
            let encoded = AvifEncoder::new()
                .with_quality(q as f32)
                .with_speed(6)
                .encode_rgba(Img::new(pixels, width, height))
                .map_err(|e| JsValue::from_str(&format!("AVIF encode error: {e}")))?;
            buf = encoded.avif_file;
        }
        "bmp" => {
            let rgba = img.to_rgba8();
            let encoder = BmpEncoder::new(&mut buf);
            encoder
                .write_image(rgba.as_raw(), rgba.width(), rgba.height(), image::ExtendedColorType::Rgba8)
                .map_err(|e| JsValue::from_str(&format!("BMP encode error: {e}")))?;
        }
        "tiff" | "tif" => {
            let rgba = img.to_rgba8();
            let cursor = Cursor::new(&mut buf);
            let encoder = TiffEncoder::new(cursor);
            encoder
                .write_image(rgba.as_raw(), rgba.width(), rgba.height(), image::ExtendedColorType::Rgba8)
                .map_err(|e| JsValue::from_str(&format!("TIFF encode error: {e}")))?;
        }
        "ico" => {
            let rgba = img.to_rgba8();
            let encoder = IcoEncoder::new(&mut buf);
            encoder
                .write_image(rgba.as_raw(), rgba.width(), rgba.height(), image::ExtendedColorType::Rgba8)
                .map_err(|e| JsValue::from_str(&format!("ICO encode error: {e}")))?;
        }
        _ => {
            return Err(JsValue::from_str(&format!("Unsupported output format: {target_format}")));
        }
    }

    Ok(buf)
}

#[wasm_bindgen]
pub fn process_image(
    input_bytes: &[u8],
    target_format: &str,
    quality: u8,
    max_width: u32,
    max_height: u32,
    _strip_exif: bool,
) -> Result<ProcessedImage, JsValue> {
    let img = image::load_from_memory(input_bytes)
        .map_err(|e| JsValue::from_str(&format!("Decode error: {e}")))?;

    let original_width = img.width();
    let original_height = img.height();

    let fmt = target_format.to_lowercase();
    let resized = resize_if_needed(img, max_width, max_height, &fmt);
    let width = resized.width();
    let height = resized.height();

    let bytes = encode_dynamic_image(&resized, &fmt, quality)?;

    Ok(ProcessedImage {
        bytes,
        width,
        height,
        original_width,
        original_height,
        format: fmt,
    })
}

#[wasm_bindgen]
pub fn process_raw_rgba(
    rgba_bytes: &[u8],
    src_width: u32,
    src_height: u32,
    target_format: &str,
    quality: u8,
    max_width: u32,
    max_height: u32,
) -> Result<ProcessedImage, JsValue> {
    let rgba = RgbaImage::from_raw(src_width, src_height, rgba_bytes.to_vec())
        .ok_or_else(|| JsValue::from_str("Invalid RGBA buffer dimensions"))?;
    let img = DynamicImage::ImageRgba8(rgba);

    let fmt = target_format.to_lowercase();
    let resized = resize_if_needed(img, max_width, max_height, &fmt);
    let width = resized.width();
    let height = resized.height();

    let bytes = encode_dynamic_image(&resized, &fmt, quality)?;

    Ok(ProcessedImage {
        bytes,
        width,
        height,
        original_width: src_width,
        original_height: src_height,
        format: fmt,
    })
}
