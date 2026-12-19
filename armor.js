// ============================================================
// NOVA RIGS — ARMOR RIG
// Complete replacement for armor.js
// Three.js r128 + GLTFLoader + OrbitControls + JSZip
// ============================================================

'use strict';

var ARMOR_ZIP_URL =
  'https://novagr4phic.github.io/Nova-rigging/armors_textures.zip';

var ARMOR_GLTF_URL =
  'https://novagr4phic.github.io/Nova-rigging/Di_armor.gltf';

// ------------------------------------------------------------
// STATE
// ------------------------------------------------------------

var armorBaseTextures = Object.create(null);
var armorTrimTextures = Object.create(null);
var armorPaletteTextures = Object.create(null);

var armorObjectUrls = [];
var armorCreatedTextures = [];

var armorZipLoaded = false;
var armorZipLoading = false;
var armorViewerStarted = false;
var armorGltfLoaded = false;
var armorGltfLoading = false;

var armorScene = null;
var armorCamera = null;
var armorRenderer = null;
var armorControls = null;
var armorMesh = null;

var armorMaterialSlots = Object.create(null);
var armorCurrentBox = null;

var armorRenderFrame = null;
var armorApplyToken = 0;
var armorEventsReady = false;

var currentArmorScale = 1;

var selectedArmorBase = null;
var selectedArmorTrim = null;
var selectedArmorPalette = null;

// ------------------------------------------------------------
// HELPERS
// ------------------------------------------------------------

function armorEl(id) {
  return document.getElementById(id);
}

function armorStatus(message) {
  var element = armorEl('armorStatus');

  if (element) {
    element.textContent = message;
  }
}

function updateArmorInfo() {
  var base = armorEl('armorBaseName');
  var trim = armorEl('armorTrimName');
  var palette = armorEl('armorPaletteName');

  if (base) {
    base.textContent = selectedArmorBase || '-';
  }

  if (trim) {
    trim.textContent = selectedArmorTrim || '-';
  }

  if (palette) {
    palette.textContent = selectedArmorPalette || '-';
  }
}

function armorDisposeTexture(texture) {
  if (texture && typeof texture.dispose === 'function') {
    texture.dispose();
  }
}

function armorTrackUrl(url) {
  if (url) {
    armorObjectUrls.push(url);
  }

  return url;
}

// ------------------------------------------------------------
// LOAD ARMOR TEXTURE ZIP
// ------------------------------------------------------------

function loadArmorTextures() {
  if (armorZipLoaded || armorZipLoading) {
    return;
  }

  if (typeof JSZip === 'undefined') {
    armorStatus('کتابخانه JSZip بارگذاری نشده است');
    return;
  }

  armorZipLoading = true;
  armorStatus('در حال بارگذاری تکسچرهای آرمور...');

  fetch(ARMOR_ZIP_URL)
    .then(function(response) {
      if (!response.ok) {
        throw new Error(
          'دانلود فایل تکسچر ناموفق بود: ' + response.status
        );
      }

      return response.blob();
    })
    .then(function(blob) {
      return JSZip.loadAsync(blob);
    })
    .then(function(zip) {
      var jobs = [];

      var baseMap = Object.create(null);
      var trimMap = Object.create(null);
      var paletteMap = Object.create(null);

      zip.forEach(function(path, file) {
        if (file.dir || !/\.png$/i.test(path)) {
          return;
        }

        var parts = path.split('/');
        var folder = parts[parts.length - 2];
        var filename = parts[parts.length - 1]
          .replace(/\.png$/i, '');

        var destination = null;

        if (folder === 'armors') {
          destination = baseMap;
        } else if (folder === 'trims') {
          destination = trimMap;
        } else if (folder === 'color pallets') {
          destination = paletteMap;
        }

        if (!destination) {
          return;
        }

        jobs.push(
          file.async('blob').then(function(data) {
            var url = armorTrackUrl(
              URL.createObjectURL(data)
            );

            destination[filename] = url;
          })
        );
      });

      return Promise.all(jobs).then(function() {
        var baseNames = Object.keys(baseMap);
        var trimNames = Object.keys(trimMap);
        var paletteNames = Object.keys(paletteMap);

        var baseCount = baseNames.filter(function(name) {
          return /_1$/.test(name);
        }).length;

        if (
          baseCount < 8 ||
          trimNames.length < 36 ||
          paletteNames.length < 17
        ) {
          throw new Error(
            'ساختار ZIP کامل نیست؛ تعداد تکسچرهای دریافت‌شده معتبر نیست'
          );
        }

        armorBaseTextures = baseMap;
        armorTrimTextures = trimMap;
        armorPaletteTextures = paletteMap;
      });
    })
    .then(function() {
      armorZipLoaded = true;
      armorZipLoading = false;

      renderArmorBaseList();
      renderArmorTrimList();
      renderArmorPaletteList();

      armorStatus('تکسچرها آماده‌اند؛ آرمور و تریم را انتخاب کن');

      if (armorViewerStarted) {
        loadArmorGltf();
      }
    })
    .catch(function(error) {
      armorZipLoading = false;

      console.error('Armor texture loading failed:', error);

      armorStatus(
        'خطا در بارگذاری تکسچرها: ' + error.message
      );
    });
}

// ------------------------------------------------------------
// CHOICE LISTS
// ------------------------------------------------------------

function makeArmorChoice(name, src, onClick) {
  var item = document.createElement('button');

  item.type = 'button';
  item.className = 'armor-item';
  item.setAttribute('data-name', name);
  item.setAttribute('aria-label', name);

  var image = document.createElement('img');

  image.src = src;
  image.alt = name;
  image.title = name;
  image.loading = 'lazy';

  item.appendChild(image);
  item.addEventListener('click', onClick);

  return item;
}

function markArmorChoice(list, selected) {
  if (!list) {
    return;
  }

  Array.prototype.forEach.call(
    list.querySelectorAll('.armor-item'),
    function(item) {
      item.classList.toggle(
        'selected',
        item === selected
      );
    }
  );
}

function renderArmorBaseList() {
  var list = armorEl('armorBaseList');

  if (!list) {
    return;
  }

  var names = Object.keys(armorBaseTextures)
    .filter(function(name) {
      return /_1$/.test(name);
    })
    .map(function(name) {
      return name.replace(/_1$/, '');
    })
    .sort();

  list.innerHTML = '';

  names.forEach(function(name) {
    var item = makeArmorChoice(
      name,
      armorBaseTextures[name + '_1'],
      function() {
        selectedArmorBase = name;

        markArmorChoice(list, item);
        updateArmorInfo();
        applyArmorSelection();
      }
    );

    list.appendChild(item);
  });

  if (!names.length) {
    list.innerHTML =
      '<div class="no-result-mini">تکسچری پیدا نشد</div>';
  }
}

function renderArmorTrimList() {
  var list = armorEl('armorTrimList');

  if (!list) {
    return;
  }

  var names = Object.keys(armorTrimTextures)
    .filter(function(name) {
      return !/_leggings$/.test(name);
    })
    .sort();

  list.innerHTML = '';

  names.forEach(function(name) {
    var item = makeArmorChoice(
      name,
      armorTrimTextures[name],
      function() {
        selectedArmorTrim =
          selectedArmorTrim === name ? null : name;

        markArmorChoice(
          list,
          selectedArmorTrim ? item : null
        );

        updateArmorInfo();
        applyArmorSelection();
      }
    );

    list.appendChild(item);
  });

  if (!names.length) {
    list.innerHTML =
      '<div class="no-result-mini">تریمی پیدا نشد</div>';
  }
}

function renderArmorPaletteList() {
  var list = armorEl('armorPaletteList');

  if (!list) {
    return;
  }

  var names = Object.keys(armorPaletteTextures)
    .filter(function(name) {
      return (
        !/_darker$/.test(name) &&
        name !== 'trim_palette'
      );
    })
    .sort();

  list.innerHTML = '';

  names.forEach(function(name) {
    var item = makeArmorChoice(
      name,
      armorPaletteTextures[name],
      function() {
        selectedArmorPalette =
          selectedArmorPalette === name ? null : name;

        markArmorChoice(
          list,
          selectedArmorPalette ? item : null
        );

        updateArmorInfo();
        applyArmorSelection();
      }
    );

    list.appendChild(item);
  });

  if (!names.length) {
    list.innerHTML =
      '<div class="no-result-mini">متریالی پیدا نشد</div>';
  }
}

// ------------------------------------------------------------
// IMAGE LOADING
// ------------------------------------------------------------

function loadArmorImage(url) {
  return new Promise(function(resolve, reject) {
    if (!url) {
      resolve(null);
      return;
    }

    var image = new Image();

    image.onload = function() {
      resolve(image);
    };

    image.onerror = function() {
      reject(
        new Error('یکی از تصاویر تکسچر قابل خواندن نیست')
      );
    };

    image.src = url;
  });
}

// ------------------------------------------------------------
// ARMOR TEXTURE COMPOSITING
// ------------------------------------------------------------

function compositeArmorTexture(
  baseUrl,
  trimUrl,
  paletteUrl
) {
  return Promise.all([
    loadArmorImage(baseUrl),
    loadArmorImage(trimUrl),
    loadArmorImage(paletteUrl)
  ]).then(function(images) {
    var base = images[0];
    var trim = images[1];
    var palette = images[2];

    if (!base) {
      throw new Error('تکسچر آرمور پایه پیدا نشد');
    }

    var width = base.naturalWidth || base.width;
    var height = base.naturalHeight || base.height;

    if (!width || !height) {
      throw new Error('ابعاد تکسچر آرمور معتبر نیست');
    }

    var canvas = document.createElement('canvas');

    canvas.width = width;
    canvas.height = height;

    var context = canvas.getContext('2d', {
      willReadFrequently: true
    });

    if (!context) {
      throw new Error('ساخت Canvas ناموفق بود');
    }

    context.imageSmoothingEnabled = false;
    context.clearRect(0, 0, width, height);
    context.drawImage(base, 0, 0, width, height);

    if (!trim || !palette) {
      return canvas;
    }

    var trimCanvas = document.createElement('canvas');

    trimCanvas.width = width;
    trimCanvas.height = height;

    var trimContext = trimCanvas.getContext('2d', {
      willReadFrequently: true
    });

    if (!trimContext) {
      throw new Error('ساخت Canvas تریم ناموفق بود');
    }

    trimContext.imageSmoothingEnabled = false;
    trimContext.clearRect(0, 0, width, height);
    trimContext.drawImage(
      trim,
      0,
      0,
      width,
      height
    );

    var paletteCanvas = document.createElement('canvas');

    paletteCanvas.width = 8;
    paletteCanvas.height = 1;

    var paletteContext = paletteCanvas.getContext('2d', {
      willReadFrequently: true
    });

    if (!paletteContext) {
      throw new Error('خواندن پالت رنگ ناموفق بود');
    }

    paletteContext.imageSmoothingEnabled = false;
    paletteContext.drawImage(
      palette,
      0,
      0,
      8,
      1
    );

    var baseData = context.getImageData(
      0,
      0,
      width,
      height
    );

    var trimData = trimContext.getImageData(
      0,
      0,
      width,
      height
    );

    var paletteData = paletteContext.getImageData(
      0,
      0,
      8,
      1
    ).data;

    for (
      var i = 0;
      i < baseData.data.length;
      i += 4
    ) {
      var alpha = trimData.data[i + 3];

      if (alpha === 0) {
        continue;
      }

      var gray = Math.round(
        (
          trimData.data[i] +
          trimData.data[i + 1] +
          trimData.data[i + 2]
        ) / 3
      );

      var paletteIndex = Math.max(
        0,
        Math.min(
          7,
          Math.round((224 - gray) / 32)
        )
      );

      var paletteOffset = paletteIndex * 4;
      var mix = alpha / 255;

      baseData.data[i] = Math.round(
        baseData.data[i] * (1 - mix) +
        paletteData[paletteOffset] * mix
      );

      baseData.data[i + 1] = Math.round(
        baseData.data[i + 1] * (1 - mix) +
        paletteData[paletteOffset + 1] * mix
      );

      baseData.data[i + 2] = Math.round(
        baseData.data[i + 2] * (1 - mix) +
        paletteData[paletteOffset + 2] * mix
      );

      baseData.data[i + 3] = Math.max(
        baseData.data[i + 3],
        alpha
      );
    }

    context.putImageData(baseData, 0, 0);

    return canvas;
  });
}

// ------------------------------------------------------------
// THREE.JS VIEWER
// ------------------------------------------------------------

function initArmorViewer() {
  armorViewerStarted = true;

  if (!armorZipLoaded) {
    loadArmorTextures();
  }

  if (!armorGltfLoaded && !armorGltfLoading) {
    loadArmorGltf();
  } else {
    resizeArmorViewer();
  }
}

window.initArmorViewer = initArmorViewer;

function loadArmorGltf() {
  var viewer = armorEl('armorViewer');

  if (
    !viewer ||
    armorGltfLoaded ||
    armorGltfLoading
  ) {
    return;
  }

  if (
    !window.THREE ||
    !THREE.GLTFLoader ||
    !THREE.OrbitControls
  ) {
    armorStatus('کتابخانه‌های سه‌بعدی بارگذاری نشده‌اند');
    return;
  }

  armorGltfLoading = true;
  armorStatus('در حال بارگذاری مدل سه‌بعدی آرمور...');

  var width = Math.max(1, viewer.clientWidth);
  var height = Math.max(1, viewer.clientHeight);

  try {
    armorScene = new THREE.Scene();

    armorCamera = new THREE.PerspectiveCamera(
      42,
      width / height,
      0.01,
      100
    );

    armorRenderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true
    });

    armorRenderer.setPixelRatio(
      Math.min(window.devicePixelRatio || 1, 2)
    );

    armorRenderer.setSize(width, height);

    if ('outputEncoding' in armorRenderer) {
      armorRenderer.outputEncoding = THREE.sRGBEncoding;
    }

    viewer.innerHTML = '';
    viewer.appendChild(armorRenderer.domElement);

    armorControls = new THREE.OrbitControls(
      armorCamera,
      armorRenderer.domElement
    );

    armorControls.enableDamping = true;
    armorControls.dampingFactor = 0.08;
    armorControls.enablePan = false;
    armorControls.minDistance = 1.1;
    armorControls.maxDistance = 8;

    armorScene.add(
      new THREE.HemisphereLight(
        0xffffff,
        0x594078,
        1.15
      )
    );

    var keyLight = new THREE.DirectionalLight(
      0xffffff,
      1.05
    );

    keyLight.position.set(4, 7, 5);
    armorScene.add(keyLight);

    var fillLight = new THREE.DirectionalLight(
      0xb78cff,
      0.45
    );

    fillLight.position.set(-4, 1, -4);
    armorScene.add(fillLight);

    var loader = new THREE.GLTFLoader();

    loader.load(
      ARMOR_GLTF_URL,

      function(gltf) {
        try {
          if (!gltf || !gltf.scene) {
            throw new Error('مدل GLTF معتبر نیست');
          }

          armorMesh = gltf.scene;
          armorMesh.scale.setScalar(currentArmorScale);
          armorMesh.position.set(0, 0, 0);

          armorScene.add(armorMesh);

          armorMaterialSlots = Object.create(null);

          armorMesh.traverse(function(object) {
            if (!object.isMesh) {
              return;
            }

            var materials = Array.isArray(object.material)
              ? object.material
              : [object.material];

            materials.forEach(function(material) {
              if (!material) {
                return;
              }

              var association =
                gltf.parser &&
                gltf.parser.associations &&
                gltf.parser.associations.get(material);

              var materialIndex =
                association &&
                typeof association.materials === 'number'
                  ? association.materials
                  : null;

              if (materialIndex === null) {
                console.warn(
                  'Armor material association not found:',
                  material
                );
                return;
              }

              if (!armorMaterialSlots[materialIndex]) {
                armorMaterialSlots[materialIndex] = [];
              }

              if (
                armorMaterialSlots[materialIndex].indexOf(
                  material
                ) === -1
              ) {
                armorMaterialSlots[materialIndex].push(
                  material
                );
              }
            });
          });

          if (
            !armorMaterialSlots[0] ||
            !armorMaterialSlots[1]
          ) {
            throw new Error(
              'متریال‌های اصلی مدل آرمور شناسایی نشدند'
            );
          }

          var bounds = new THREE.Box3().setFromObject(
            armorMesh
          );

          var center = bounds.getCenter(
            new THREE.Vector3()
          );

          var size = bounds.getSize(
            new THREE.Vector3()
          );

          var maxDim = Math.max(
            size.x,
            size.y,
            size.z
          ) || 1;

          armorCurrentBox = {
            center: center,
            maxDim: maxDim
          };

          armorCamera.position.set(
            center.x + maxDim * 1.8,
            center.y + maxDim * 0.8,
            center.z + maxDim * 1.8
          );

          armorControls.target.copy(center);
          armorControls.update();

          armorGltfLoaded = true;
          armorGltfLoading = false;

          if (armorZipLoaded && selectedArmorBase) {
            applyArmorSelection();
          } else {
            armorStatus(
              'مدل آرمور آماده است؛ یک آرمور انتخاب کن'
            );
          }
        } catch (error) {
          console.error(
            'Armor model setup failed:',
            error
          );

          armorGltfLoading = false;
          armorGltfLoaded = false;

          armorStatus(
            'خطا در آماده‌سازی مدل: ' + error.message
          );
        }
      },

      undefined,

      function(error) {
        console.error(
          'Armor GLTF load failed:',
          error
        );

        armorGltfLoading = false;
        armorGltfLoaded = false;

        armorStatus(
          'خطا در بارگذاری مدل سه‌بعدی آرمور'
        );
      }
    );

    if (!armorRenderFrame) {
      animateArmorViewer();
    }

    window.addEventListener(
      'resize',
      resizeArmorViewer
    );
  } catch (error) {
    console.error(
      'Armor viewer initialization failed:',
      error
    );

    armorGltfLoading = false;
    armorStatus(
      'خطا در ساخت نمایشگر آرمور: ' + error.message
    );

    disposeArmorViewer();
  }
}

function animateArmorViewer() {
  if (!armorRenderer || !armorScene || !armorCamera) {
    armorRenderFrame = null;
    return;
  }

  armorRenderFrame = requestAnimationFrame(
    animateArmorViewer
  );

  if (armorControls) {
    armorControls.update();
  }

  armorRenderer.render(
    armorScene,
    armorCamera
  );
}

function resizeArmorViewer() {
  var viewer = armorEl('armorViewer');

  if (
    !viewer ||
    !armorRenderer ||
    !armorCamera
  ) {
    return;
  }

  var width = Math.max(1, viewer.clientWidth);
  var height = Math.max(1, viewer.clientHeight);

  armorCamera.aspect = width / height;
  armorCamera.updateProjectionMatrix();

  armorRenderer.setSize(width, height);
}

function disposeArmorViewer() {
  if (armorRenderFrame) {
    cancelAnimationFrame(armorRenderFrame);
    armorRenderFrame = null;
  }

  if (armorControls) {
    armorControls.dispose();
    armorControls = null;
  }

  if (armorMesh) {
    armorScene.remove(armorMesh);
    armorMesh = null;
  }

  if (armorRenderer) {
    armorRenderer.dispose();

    if (
      armorRenderer.domElement &&
      armorRenderer.domElement.parentNode
    ) {
      armorRenderer.domElement.parentNode.removeChild(
        armorRenderer.domElement
      );
    }

    armorRenderer = null;
  }

  armorScene = null;
  armorCamera = null;
  armorGltfLoaded = false;
  armorGltfLoading = false;

  armorMaterialSlots = Object.create(null);
}

// ------------------------------------------------------------
// APPLY TEXTURES TO GLTF MATERIALS
// ------------------------------------------------------------

function replaceArmorMaterialMap(
  materialIndex,
  canvas
) {
  var materials = armorMaterialSlots[materialIndex] || [];

  if (!materials.length) {
    throw new Error(
      'متریال شماره ' + materialIndex + ' پیدا نشد'
    );
  }

  var texture = new THREE.CanvasTexture(canvas);

  texture.flipY = false;
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestFilter;
  texture.generateMipmaps = false;

  if ('encoding' in texture) {
    texture.encoding = THREE.sRGBEncoding;
  }

  armorCreatedTextures.push(texture);

  var oldTextures = [];

  materials.forEach(function(material) {
    if (
      material.map &&
      material.map !== texture &&
      oldTextures.indexOf(material.map) === -1
    ) {
      oldTextures.push(material.map);
    }

    material.map = texture;
    material.alphaTest = 0.05;
    material.transparent = false;
    material.side = THREE.DoubleSide;
    material.needsUpdate = true;
  });

  oldTextures.forEach(function(oldTexture) {
    armorDisposeTexture(oldTexture);
  });
}

// ------------------------------------------------------------
// APPLY CURRENT SELECTION
// ------------------------------------------------------------

function applyArmorSelection() {
  var button = armorEl('armorDlBtn');

  if (button) {
    button.disabled = !selectedArmorBase;
  }

  if (!selectedArmorBase) {
    armorStatus('اول یک آرمور پایه انتخاب کن');
    return;
  }

  if (!armorZipLoaded) {
    armorStatus('در حال بارگذاری تکسچرها...');
    return;
  }

  var mainBase =
    armorBaseTextures[selectedArmorBase + '_1'];

  var legBase =
    armorBaseTextures[selectedArmorBase + '_2'] ||
    mainBase;

  if (!mainBase || !legBase) {
    armorStatus('تکسچر آرمور انتخاب‌شده کامل نیست');
    return;
  }

  var mainTrim = selectedArmorTrim
    ? armorTrimTextures[selectedArmorTrim]
    : null;

  var legTrim = selectedArmorTrim
    ? armorTrimTextures[
        selectedArmorTrim + '_leggings'
      ]
    : null;

  if (selectedArmorTrim && (!mainTrim || !legTrim)) {
    armorStatus('فایل تریم انتخاب‌شده کامل نیست');
    return;
  }

  var palette = selectedArmorPalette
    ? armorPaletteTextures[selectedArmorPalette]
    : null;

  if (selectedArmorTrim && !palette) {
    armorStatus('برای اعمال تریم، یک متریال انتخاب کن');
    return;
  }

  var token = ++armorApplyToken;

  armorStatus('در حال ساخت پیش‌نمایش آرمور...');

  Promise.all([
    compositeArmorTexture(
      mainBase,
      mainTrim,
      palette
    ),

    compositeArmorTexture(
      legBase,
      legTrim,
      palette
    )
  ])
    .then(function(canvases) {
      if (token !== armorApplyToken) {
        return;
      }

      if (armorGltfLoaded) {
        // GLTF material 0 = leggings texture
        // GLTF material 1 = main armor texture
        replaceArmorMaterialMap(0, canvases[1]);
        replaceArmorMaterialMap(1, canvases[0]);
      }

      armorStatus(
        armorGltfLoaded
          ? 'پیش‌نمایش آرمور به‌روزرسانی شد'
          : 'تکسچرها آماده‌اند؛ در انتظار بارگذاری مدل'
      );
    })
    .catch(function(error) {
      if (token !== armorApplyToken) {
        return;
      }

      console.error(
        'Armor texture compositing failed:',
        error
      );

      armorStatus(
        'خطا در ساخت پیش‌نمایش: ' + error.message
      );
    });
}

// ------------------------------------------------------------
// EXPORT HELPERS
// ------------------------------------------------------------

function canvasToBlob(canvas) {
  return new Promise(function(resolve, reject) {
    canvas.toBlob(
      function(blob) {
        if (blob) {
          resolve(blob);
        } else {
          reject(
            new Error('ساخت فایل PNG ناموفق بود')
          );
        }
      },
      'image/png'
    );
  });
}

function armorGetImageIndex(gltf, materialIndex) {
  var material = gltf.materials &&
    gltf.materials[materialIndex];

  if (
    !material ||
    !material.pbrMetallicRoughness ||
    !material.pbrMetallicRoughness.baseColorTexture
  ) {
    throw new Error(
      'ساختار متریال GLTF معتبر نیست'
    );
  }

  var textureIndex =
    material.pbrMetallicRoughness.baseColorTexture.index;

  var texture = gltf.textures &&
    gltf.textures[textureIndex];

  if (
    !texture ||
    typeof texture.source !== 'number'
  ) {
    throw new Error(
      'تصویر متریال GLTF پیدا نشد'
    );
  }

  return texture.source;
}

// ------------------------------------------------------------
// EXPORT ARMOR ZIP
// ------------------------------------------------------------

function downloadArmorRig() {
  if (!selectedArmorBase) {
    alert('اول یک آرمور پایه انتخاب کن!');
    return;
  }

  if (!armorZipLoaded) {
    armorStatus('هنوز تکسچرها بارگذاری نشده‌اند');
    return;
  }

  if (typeof JSZip === 'undefined') {
    armorStatus('کتابخانه JSZip در دسترس نیست');
    return;
  }

  var button = armorEl('armorDlBtn');

  if (button) {
    button.disabled = true;
  }

  var mainBase =
    armorBaseTextures[selectedArmorBase + '_1'];

  var legBase =
    armorBaseTextures[selectedArmorBase + '_2'] ||
    mainBase;

  var mainTrim = selectedArmorTrim
    ? armorTrimTextures[selectedArmorTrim]
    : null;

  var legTrim = selectedArmorTrim
    ? armorTrimTextures[
        selectedArmorTrim + '_leggings'
      ]
    : null;

  var palette = selectedArmorPalette
    ? armorPaletteTextures[selectedArmorPalette]
    : null;

  if (
    !mainBase ||
    !legBase ||
    (selectedArmorTrim && (!mainTrim || !legTrim)) ||
    (selectedArmorTrim && !palette)
  ) {
    if (button) {
      button.disabled = false;
    }

    armorStatus(
      'تکسچرهای موردنیاز برای خروجی کامل نیستند'
    );

    return;
  }

  armorStatus('در حال آماده‌سازی فایل خروجی...');

  Promise.all([
    compositeArmorTexture(
      mainBase,
      mainTrim,
      palette
    ),

    compositeArmorTexture(
      legBase,
      legTrim,
      palette
    )
  ])
    .then(function(canvases) {
      return Promise.all([
        canvasToBlob(canvases[0]),
        canvasToBlob(canvases[1])
      ]);
    })
    .then(function(blobs) {
      return fetch(ARMOR_GLTF_URL)
        .then(function(response) {
          if (!response.ok) {
            throw new Error(
              'دانلود مدل GLTF ناموفق بود: ' +
              response.status
            );
          }

          return response.json();
        })
        .then(function(gltf) {
          if (
            !gltf ||
            !gltf.images ||
            gltf.images.length < 2 ||
            !gltf.materials ||
            gltf.materials.length < 2 ||
            !gltf.textures ||
            gltf.textures.length < 2
          ) {
            throw new Error(
              'ساختار فایل GLTF برای خروجی معتبر نیست'
            );
          }

          // Identify image references through materials,
          // instead of relying on image array order.
          var leggingsImageIndex =
            armorGetImageIndex(gltf, 0);

          var mainImageIndex =
            armorGetImageIndex(gltf, 1);

          if (
            leggingsImageIndex === mainImageIndex ||
            !gltf.images[leggingsImageIndex] ||
            !gltf.images[mainImageIndex]
          ) {
            throw new Error(
              'اتصال تصاویر متریال‌های GLTF معتبر نیست'
            );
          }

          gltf.images[leggingsImageIndex].uri =
            'texture_leggings.png';

          gltf.images[leggingsImageIndex].mimeType =
            'image/png';

          delete gltf.images[leggingsImageIndex].bufferView;

          gltf.images[mainImageIndex].uri =
            'texture_main.png';

          gltf.images[mainImageIndex].mimeType =
            'image/png';

          delete gltf.images[mainImageIndex].bufferView;

          var zip = new JSZip();

          zip.file(
            'model.gltf',
            JSON.stringify(gltf)
          );

          zip.file(
            'texture_main.png',
            blobs[0]
          );

          zip.file(
            'texture_leggings.png',
            blobs[1]
          );

          return zip.generateAsync({
            type: 'blob',
            compression: 'DEFLATE',
            compressionOptions: {
              level: 6
            }
          });
        });
    })
    .then(function(blob) {
      var url = URL.createObjectURL(blob);

      var anchor = document.createElement('a');

      anchor.href = url;

      anchor.download =
        'nova-rigs-' +
        selectedArmorBase +
        '-armor.zip';

      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();

      setTimeout(function() {
        URL.revokeObjectURL(url);
      }, 3000);

      armorStatus('فایل ZIP آرمور آماده شد');
    })
    .catch(function(error) {
      console.error(
        'Armor export failed:',
        error
      );

      armorStatus(
        'خطا در خروجی گرفتن: ' + error.message
      );

      alert(
        'خطا در ساخت ZIP: ' + error.message
      );
    })
    .finally(function() {
      if (button) {
        button.disabled = !selectedArmorBase;
      }
    });
}

// ------------------------------------------------------------
// RESET
// ------------------------------------------------------------

function resetArmor() {
  selectedArmorBase = null;
  selectedArmorTrim = null;
  selectedArmorPalette = null;

  armorApplyToken++;

  [
    'armorBaseList',
    'armorTrimList',
    'armorPaletteList'
  ].forEach(function(id) {
    var list = armorEl(id);

    if (list) {
      markArmorChoice(list, null);
    }
  });

  currentArmorScale = 1;

  var slider = armorEl('armorScale');
  var value = armorEl('asv');

  if (slider) {
    slider.value = '1';
  }

  if (value) {
    value.textContent = '1.0';
  }

  if (armorMesh) {
    armorMesh.scale.setScalar(1);
  }

  updateArmorInfo();

  if (armorEl('armorDlBtn')) {
    armorEl('armorDlBtn').disabled = true;
  }

  armorStatus('آرمور و تریم را انتخاب کن');
}

// ------------------------------------------------------------
// SCALE
// ------------------------------------------------------------

function setupArmorScale() {
  var slider = armorEl('armorScale');
  var value = armorEl('asv');

  if (!slider || slider.dataset.armorReady === '1') {
    return;
  }

  slider.dataset.armorReady = '1';

  slider.addEventListener('input', function() {
    var scale = parseFloat(slider.value);

    if (!Number.isFinite(scale)) {
      scale = 1;
    }

    currentArmorScale = Math.max(0.1, scale);

    if (value) {
      value.textContent =
        currentArmorScale.toFixed(1);
    }

    if (armorMesh) {
      armorMesh.scale.setScalar(
        currentArmorScale
      );
    }
  });
}

// ------------------------------------------------------------
// BUTTONS
// ------------------------------------------------------------

function setupArmorButtons() {
  if (armorEventsReady) {
    return;
  }

  armorEventsReady = true;

  var download = armorEl('armorDlBtn');
  var reset = armorEl('armorResetBtn');
  var resetView = armorEl('armorResetViewBtn');

  if (download) {
    download.addEventListener(
      'click',
      downloadArmorRig
    );
  }

  if (reset) {
    reset.addEventListener(
      'click',
      resetArmor
    );
  }

  if (resetView) {
    resetView.addEventListener(
      'click',
      function() {
        if (
          !armorCurrentBox ||
          !armorCamera ||
          !armorControls
        ) {
          return;
        }

        var center = armorCurrentBox.center;
        var distance =
          armorCurrentBox.maxDim * 1.8;

        armorCamera.position.set(
          center.x + distance,
          center.y + distance * 0.45,
          center.z + distance
        );

        armorControls.target.copy(center);
        armorControls.update();
      }
    );
  }
}

// ------------------------------------------------------------
// STARTUP
// ------------------------------------------------------------

setupArmorScale();
setupArmorButtons();
loadArmorTextures();

window.addEventListener(
  'beforeunload',
  function() {
    armorObjectUrls.forEach(function(url) {
      URL.revokeObjectURL(url);
    });

    armorCreatedTextures.forEach(function(texture) {
      armorDisposeTexture(texture);
    });

    if (armorRenderFrame) {
      cancelAnimationFrame(armorRenderFrame);
      armorRenderFrame = null;
    }

    if (armorControls) {
      armorControls.dispose();
    }

    if (armorRenderer) {
      armorRenderer.dispose();
    }
  }
);
