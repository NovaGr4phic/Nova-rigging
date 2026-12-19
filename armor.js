
// ===== Nova Armor Rig - Final Texture Loading Fix =====

var ARMOR_ZIP_URL = 'https://novagr4phic.github.io/Nova-rigging/armors_textures.zip';
var ARMOR_GLTF_URL = 'https://novagr4phic.github.io/Nova-rigging/Di_armor.gltf';

var armorBaseTextures = {};
var armorTrimTextures = {};
var armorPaletteTextures = {};
var armorObjectUrls = [];
var armorZipLoaded = false;
var armorZipLoading = false;
var armorViewerStarted = false;
var armorGltfLoaded = false;

var armorScene, armorCamera, armorRenderer, armorControls;
var armorMesh = null;
var armorMaterialSlots = {};
var armorCurrentBox = null;
var currentArmorScale = 1;
var selectedArmorBase = null;
var selectedArmorTrim = null;
var selectedArmorPalette = null;
var armorRenderFrame = null;

function armorEl(id) {
  return document.getElementById(id);
}

function loadArmorTextures() {
  if (armorZipLoading || armorZipLoaded) return;

  armorZipLoading = true;
  updateArmorStatus('در حال بارگذاری تکسچرهای آرمور...');

  function clearArmorTextures() {
    armorObjectUrls.forEach(function(url) {
      URL.revokeObjectURL(url);
    });

    armorObjectUrls = [];
    armorBaseTextures = {};
    armorTrimTextures = {};
    armorPaletteTextures = {};
  }

  function storeArmorTexture(path, blob) {
    var parts = path.split('/');
    var folder = parts[parts.length - 2];
    var filename = parts[parts.length - 1].replace(/\.png$/i, '');

    var url = URL.createObjectURL(blob);
    armorObjectUrls.push(url);

    if (folder === 'armors') {
      armorBaseTextures[filename] = url;
    } else if (folder === 'trims') {
      armorTrimTextures[filename] = url;
    } else if (folder === 'color pallets') {
      armorPaletteTextures[filename] = url;
    }
  }

  function validateArmorTextures() {
    var baseCount = Object.keys(armorBaseTextures).filter(function(name) {
      return /_1$/.test(name);
    }).length;

    var trimCount = Object.keys(armorTrimTextures).length;
    var paletteCount = Object.keys(armorPaletteTextures).length;

    if (baseCount < 8 || trimCount < 36 || paletteCount < 17) {
      throw new Error(
        'فایل‌های تکسچر ناقص دریافت شدند (آرمور: ' +
        baseCount + '، تریم: ' + trimCount +
        '، متریال: ' + paletteCount + ')'
      );
    }
  }

  function finishArmorLoading() {
    validateArmorTextures();

    armorZipLoaded = true;
    armorZipLoading = false;

    renderArmorBaseList();
    renderArmorTrimList();
    renderArmorPaletteList();

    updateArmorStatus('آرمور، تریم و متریال رو انتخاب کن');

    if (armorViewerStarted) {
      loadArmorGltf();
    }
  }

  function loadIndividualTextures() {
    var base = new URL('.', ARMOR_ZIP_URL).href;

    var files = [
      'armors_textures/armors/chain_1.png',
      'armors_textures/armors/chain_2.png',
      'armors_textures/armors/chainmail_baby.png',
      'armors_textures/armors/cloth_1.png',
      'armors_textures/armors/cloth_2.png',
      'armors_textures/armors/copper_1.png',
      'armors_textures/armors/copper_2.png',
      'armors_textures/armors/copper_baby.png',
      'armors_textures/armors/diamond_1.png',
      'armors_textures/armors/diamond_2.png',
      'armors_textures/armors/diamond_baby.png',
      'armors_textures/armors/elytra.png',
      'armors_textures/armors/gold_1.png',
      'armors_textures/armors/gold_2.png',
      'armors_textures/armors/gold_baby.png',
      'armors_textures/armors/iron_1.png',
      'armors_textures/armors/iron_2.png',
      'armors_textures/armors/iron_baby.png',
      'armors_textures/armors/netherite_1.png',
      'armors_textures/armors/netherite_2.png',
      'armors_textures/armors/netherite_baby.png',
      'armors_textures/armors/turtle_1.png',
      'armors_textures/armors/turtle_scute_baby.png',

      'armors_textures/color%20pallets/amethyst.png',
      'armors_textures/color%20pallets/copper.png',
      'armors_textures/color%20pallets/copper_darker.png',
      'armors_textures/color%20pallets/diamond.png',
      'armors_textures/color%20pallets/diamond_darker.png',
      'armors_textures/color%20pallets/emerald.png',
      'armors_textures/color%20pallets/gold.png',
      'armors_textures/color%20pallets/gold_darker.png',
      'armors_textures/color%20pallets/iron.png',
      'armors_textures/color%20pallets/iron_darker.png',
      'armors_textures/color%20pallets/lapis.png',
      'armors_textures/color%20pallets/netherite.png',
      'armors_textures/color%20pallets/netherite_darker.png',
      'armors_textures/color%20pallets/quartz.png',
      'armors_textures/color%20pallets/redstone.png',
      'armors_textures/color%20pallets/resin.png',
      'armors_textures/color%20pallets/trim_palette.png',

      'armors_textures/trims/bolt.png',
      'armors_textures/trims/bolt_leggings.png',
      'armors_textures/trims/coast.png',
      'armors_textures/trims/coast_leggings.png',
      'armors_textures/trims/dune.png',
      'armors_textures/trims/dune_leggings.png',
      'armors_textures/trims/eye.png',
      'armors_textures/trims/eye_leggings.png',
      'armors_textures/trims/flow.png',
      'armors_textures/trims/flow_leggings.png',
      'armors_textures/trims/host.png',
      'armors_textures/trims/host_leggings.png',
      'armors_textures/trims/raiser.png',
      'armors_textures/trims/raiser_leggings.png',
      'armors_textures/trims/rib.png',
      'armors_textures/trims/rib_leggings.png',
      'armors_textures/trims/sentry.png',
      'armors_textures/trims/sentry_leggings.png',
      'armors_textures/trims/shaper.png',
      'armors_textures/trims/shaper_leggings.png',
      'armors_textures/trims/silence.png',
      'armors_textures/trims/silence_leggings.png',
      'armors_textures/trims/snout.png',
      'armors_textures/trims/snout_leggings.png',
      'armors_textures/trims/spire.png',
      'armors_textures/trims/spire_leggings.png',
      'armors_textures/trims/tide.png',
      'armors_textures/trims/tide_leggings.png',
      'armors_textures/trims/vex.png',
      'armors_textures/trims/vex_leggings.png',
      'armors_textures/trims/ward.png',
      'armors_textures/trims/ward_leggings.png',
      'armors_textures/trims/wayfinder.png',
      'armors_textures/trims/wayfinder_leggings.png',
      'armors_textures/trims/wild.png',
      'armors_textures/trims/wild_leggings.png'
    ];

    var index = 0;

    function loadBatch() {
      var batch = files.slice(index, index + 8);
      index += 8;

      if (!batch.length) {
        return Promise.resolve();
      }

      return Promise.all(batch.map(function(path) {
        return fetch(base + path)
          .then(function(response) {
            if (!response.ok) {
              throw new Error(
                'دریافت تصویر ناموفق بود (' +
                response.status + '): ' + path
              );
            }

            return response.blob();
          })
          .then(function(blob) {
            storeArmorTexture(decodeURIComponent(path), blob);
          });
      })).then(loadBatch);
    }

    return loadBatch();
  }

  function loadZipTextures() {
    var ZipLibrary = window.JSZip ||
      (typeof JSZip !== 'undefined' ? JSZip : null);

    if (!ZipLibrary || typeof ZipLibrary.loadAsync !== 'function') {
      return Promise.reject(
        new Error('کتابخانه JSZip در دسترس نیست')
      );
    }

    return fetch(ARMOR_ZIP_URL)
      .then(function(response) {
        if (!response.ok) {
          throw new Error(
            'دانلود فایل ZIP ناموفق بود (' + response.status + ')'
          );
        }

        return response.blob();
      })
      .then(function(blob) {
        return ZipLibrary.loadAsync(blob);
      })
      .then(function(zip) {
        var jobs = [];

        zip.forEach(function(path, file) {
          if (file.dir || !/\.png$/i.test(path)) return;

          jobs.push(
            file.async('blob').then(function(blob) {
              storeArmorTexture(path, blob);
            })
          );
        });

        return Promise.all(jobs);
      })
      .then(validateArmorTextures);
  }

  loadZipTextures()
    .catch(function(error) {
      console.warn(
        'Armor ZIP loading failed; switching to direct PNG loading:',
        error
      );

      clearArmorTextures();
      updateArmorStatus('در حال بارگذاری مستقیم تکسچرهای آرمور...');

      return loadIndividualTextures();
    })
    .then(finishArmorLoading)
    .catch(function(error) {
      armorZipLoading = false;
      armorZipLoaded = false;

      console.error('Armor texture loading failed:', error);
      clearArmorTextures();

      [
        'armorBaseList',
        'armorTrimList',
        'armorPaletteList'
      ].forEach(function(id) {
        var list = armorEl(id);

        if (list) {
          list.innerHTML =
            '<div class="no-result-mini">بارگذاری ناموفق بود</div>';
        }
      });

      updateArmorStatus(
        'خطا در بارگذاری آرمور: ' +
        (error && error.message ? error.message : String(error))
      );
    });
}

function initArmorViewer() {
  armorViewerStarted = true;

  if (!armorZipLoaded) {
    loadArmorTextures();
  }

  if (!armorGltfLoaded && armorEl('armorViewer') && !armorRenderer) {
    loadArmorGltf();
  } else {
    resizeArmorViewer();
  }
}

window.initArmorViewer = initArmorViewer;

function loadArmorGltf() {
  var viewer = armorEl('armorViewer');

  if (!viewer || armorRenderer || !window.THREE) return;

  var width = Math.max(1, viewer.clientWidth);
  var height = Math.max(1, viewer.clientHeight);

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
  armorRenderer.outputEncoding = THREE.sRGBEncoding;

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
    new THREE.HemisphereLight(0xffffff, 0x594078, 1.15)
  );

  var keyLight = new THREE.DirectionalLight(0xffffff, 1.05);
  keyLight.position.set(4, 7, 5);
  armorScene.add(keyLight);

  var fillLight = new THREE.DirectionalLight(0xb78cff, 0.45);
  fillLight.position.set(-4, 1, -4);
  armorScene.add(fillLight);

  var loader = new THREE.GLTFLoader();

  loader.load(
    ARMOR_GLTF_URL,
    function(gltf) {
      armorMesh = gltf.scene;
      armorMesh.scale.setScalar(currentArmorScale);
      armorMesh.position.set(0, 0, 0);

      armorScene.add(armorMesh);

      armorMaterialSlots = {};

      armorMesh.traverse(function(object) {
        if (!object.isMesh) return;

        var materials = Array.isArray(object.material)
          ? object.material
          : [object.material];

        materials.forEach(function(material) {
          if (!material) return;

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
            var keys = Object.keys(armorMaterialSlots);
            materialIndex = keys.length ? Number(keys[0]) : 0;
          }

          if (!armorMaterialSlots[materialIndex]) {
            armorMaterialSlots[materialIndex] = [];
          }

          if (
            armorMaterialSlots[materialIndex].indexOf(material) === -1
          ) {
            armorMaterialSlots[materialIndex].push(material);
          }
        });
      });

      var bounds = new THREE.Box3().setFromObject(armorMesh);
      var center = bounds.getCenter(new THREE.Vector3());
      var size = bounds.getSize(new THREE.Vector3());

      var maxDim = Math.max(size.x, size.y, size.z) || 1;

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

      applyArmorSelection();

      updateArmorStatus(
        'مدل آرمور آماده است؛ یک آرمور انتخاب کن'
      );
    },
    undefined,
    function(error) {
      console.error('Armor GLTF load failed:', error);
      updateArmorStatus('خطا در بارگذاری مدل سه‌بعدی آرمور');
    }
  );

  function animate() {
    armorRenderFrame = requestAnimationFrame(animate);

    if (armorControls) {
      armorControls.update();
    }

    if (armorRenderer && armorScene && armorCamera) {
      armorRenderer.render(armorScene, armorCamera);
    }
  }

  animate();

  window.addEventListener('resize', resizeArmorViewer);
}

function resizeArmorViewer() {
  var viewer = armorEl('armorViewer');

  if (!viewer || !armorRenderer || !armorCamera) return;

  var width = Math.max(1, viewer.clientWidth);
  var height = Math.max(1, viewer.clientHeight);

  armorCamera.aspect = width / height;
  armorCamera.updateProjectionMatrix();

  armorRenderer.setSize(width, height);
}

function renderArmorBaseList() {
  var list = armorEl('armorBaseList');

  if (!list) return;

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
    list.innerHTML = '<div class="no-result-mini">تکسچری پیدا نشد</div>';
  }
}

function renderArmorTrimList() {
  var list = armorEl('armorTrimList');

  if (!list) return;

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

        markArmorChoice(list, selectedArmorTrim ? item : null);
        updateArmorInfo();
        applyArmorSelection();
      }
    );

    list.appendChild(item);
  });

  if (!names.length) {
    list.innerHTML = '<div class="no-result-mini">تریمی پیدا نشد</div>';
  }
}

function renderArmorPaletteList() {
  var list = armorEl('armorPaletteList');

  if (!list) return;

  var names = Object.keys(armorPaletteTextures)
    .filter(function(name) {
      return !/_darker$/.test(name) && name !== 'trim_palette';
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

        markArmorChoice(list, selectedArmorPalette ? item : null);
        updateArmorInfo();
        applyArmorSelection();
      }
    );

    list.appendChild(item);
  });

  if (!names.length) {
    list.innerHTML = '<div class="no-result-mini">متریالی پیدا نشد</div>';
  }
}

function makeArmorChoice(name, src, onClick) {
  var item = document.createElement('button');

  item.type = 'button';
  item.className = 'armor-item';
  item.setAttribute('data-name', name);
  item.setAttribute('aria-label', name);

  var img = document.createElement('img');

  img.src = src;
  img.alt = name;
  img.title = name;

  item.appendChild(img);
  item.addEventListener('click', onClick);

  return item;
}

function markArmorChoice(list, selected) {
  Array.prototype.forEach.call(
    list.querySelectorAll('.armor-item'),
    function(item) {
      item.classList.toggle('selected', item === selected);
    }
  );
}

function loadArmorImage(url) {
  return new Promise(function(resolve, reject) {
    if (!url) return resolve(null);

    var image = new Image();

    image.onload = function() {
      resolve(image);
    };

    image.onerror = function() {
      reject(new Error('یکی از تکسچرها قابل خواندن نیست'));
    };

    image.src = url;
  });
}

function compositeArmorTexture(baseUrl, trimUrl, paletteUrl) {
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

    var canvas = document.createElement('canvas');

    canvas.width = width;
    canvas.height = height;

    var ctx = canvas.getContext('2d', {
      willReadFrequently: true
    });

    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(base, 0, 0);

    if (trim && palette) {
      var trimCanvas = document.createElement('canvas');

      trimCanvas.width = width;
      trimCanvas.height = height;

      var trimCtx = trimCanvas.getContext('2d', {
        willReadFrequently: true
      });

      trimCtx.imageSmoothingEnabled = false;
      trimCtx.drawImage(trim, 0, 0, width, height);

      var baseData = ctx.getImageData(0, 0, width, height);
      var maskData = trimCtx.getImageData(0, 0, width, height);

      var paletteCanvas = document.createElement('canvas');

      paletteCanvas.width = 8;
      paletteCanvas.height = 1;

      var paletteCtx = paletteCanvas.getContext('2d', {
        willReadFrequently: true
      });

      paletteCtx.drawImage(palette, 0, 0, 8, 1);

      var paletteData = paletteCtx.getImageData(
        0, 0, 8, 1
      ).data;

      for (var i = 0; i < baseData.data.length; i += 4) {
        var alpha = maskData.data[i + 3];

        if (!alpha) continue;

        var gray = Math.round(
          (
            maskData.data[i] +
            maskData.data[i + 1] +
            maskData.data[i + 2]
          ) / 3
        );

        var paletteIndex = Math.max(
          0,
          Math.min(7, Math.round((224 - gray) / 32))
        );

        var p = paletteIndex * 4;
        var mix = alpha / 255;

        baseData.data[i] = Math.round(
          baseData.data[i] * (1 - mix) +
          paletteData[p] * mix
        );

        baseData.data[i + 1] = Math.round(
          baseData.data[i + 1] * (1 - mix) +
          paletteData[p + 1] * mix
        );

        baseData.data[i + 2] = Math.round(
          baseData.data[i + 2] * (1 - mix) +
          paletteData[p + 2] * mix
        );

        baseData.data[i + 3] = Math.max(
          baseData.data[i + 3],
          alpha
        );
      }

      ctx.putImageData(baseData, 0, 0);
    }

    return canvas;
  });
}

function canvasToBlob(canvas) {
  return new Promise(function(resolve, reject) {
    canvas.toBlob(function(blob) {
      if (blob) {
        resolve(blob);
      } else {
        reject(new Error('ساخت PNG ناموفق بود'));
      }
    }, 'image/png');
  });
}

var armorApplyToken = 0;

function applyArmorSelection() {
  var button = armorEl('armorDlBtn');

  if (button) {
    button.disabled = !selectedArmorBase;
  }

  if (!selectedArmorBase) {
    updateArmorStatus('اول یک آرمور پایه انتخاب کن');
    return;
  }

  if (!armorZipLoaded) return;

  var token = ++armorApplyToken;

  updateArmorStatus('در حال ساخت پیش‌نمایش تکسچر...');

  var mainBase = armorBaseTexts = new THREE.OrbitControls(
    armorCamera,
    armorRenderer.domElement
  );

  armorControls.enableDamping = true;
  armorControls.dampingFactor = 0.08;
  armorControls.enablePan = false;
  armorControls.minDistance = 1.1;
  armorControls.maxDistance = 8;

  armorScene.add(
    new THREE.HemisphereLight(0xffffff, 0x594078, 1.15)
  );

  var keyLight = new THREE.DirectionalLight(0xffffff, 1.05);
  keyLight.position.set(4, 7, 5);
  armorScene.add(keyLight);

  var fillLight = new THREE.DirectionalLight(0xb78cff, 0.45);
  fillLight.position.set(-4, 1, -4);
  armorScene.add(fillLight);

  var loader = new THREE.GLTFLoader();

  loader.load(
    ARMOR_GLTF_URL,
    function(gltf) {
      armorMesh = gltf.scene;
      armorMesh.scale.setScalar(currentArmorScale);
      armorMesh.position.set(0, 0, 0);

      armorScene.add(armorMesh);

      armorMaterialSlots = {};

      armorMesh.traverse(function(object) {
        if (!object.isMesh) return;

        var materials = Array.isArray(object.material)
          ? object.material
          : [object.material];

        materials.forEach(function(material) {
          if (!material) return;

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
            var keys = Object.keys(armorMaterialSlots);
            materialIndex = keys.length ? Number(keys[0]) : 0;
          }

          if (!armorMaterialSlots[materialIndex]) {
            armorMaterialSlots[materialIndex] = [];
          }

          if (
            armorMaterialSlots[materialIndex].indexOf(material) === -1
          ) {
            armorMaterialSlots[materialIndex].push(material);
          }
        });
      });

      var bounds = new THREE.Box3().setFromObject(armorMesh);
      var center = bounds.getCenter(new THREE.Vector3());
      var size = bounds.getSize(new THREE.Vector3());

      var maxDim = Math.max(size.x, size.y, size.z) || 1;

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

      applyArmorSelection();

      updateArmorStatus(
        'مدل آرمور آماده است؛ یک آرمور انتخاب کن'
      );
    },
    undefined,
    function(error) {
      console.error('Armor GLTF load failed:', error);
      updateArmorStatus('خطا در بارگذاری مدل سه‌بعدی آرمور');
    }
  );

  function animate() {
    armorRenderFrame = requestAnimationFrame(animate);

    if (armorControls) {
      armorControls.update();
    }

    if (armorRenderer && armorScene && armorCamera) {
      armorRenderer.render(armorScene, armorCamera);
    }
  }

  animate();

  window.addEventListener('resize', resizeArmorViewer);
}

function resizeArmorViewer() {
  var viewer = armorEl('armorViewer');

  if (!viewer || !armorRenderer || !armorCamera) return;

  var width = Math.max(1, viewer.clientWidth);
  var height = Math.max(1, viewer.clientHeight);

  armorCamera.aspect = width / height;
  armorCamera.updateProjectionMatrix();

  armorRenderer.setSize(width, height);
}

function renderArmorBaseList() {
  var list = armorEl('armorBaseList');

  if (!list) return;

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
    list.innerHTML = '<div class="no-result-mini">تکسچری پیدا نشد</div>';
  }
}

function renderArmorTrimList() {
  var list = armorEl('armorTrimList');

  if (!list) return;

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

        markArmorChoice(list, selectedArmorTrim ? item : null);
        updateArmorInfo();
        applyArmorSelection();
      }
    );

    list.appendChild(item);
  });

  if (!names.length) {
    list.innerHTML = '<div class="no-result-mini">تریمی پیدا نشد</div>';
  }
}

function renderArmorPaletteList() {
  var list = armorEl('armorPaletteList');

  if (!list) return;

  var names = Object.keys(armorPaletteTextures)
    .filter(function(name) {
      return !/_darker$/.test(name) && name !== 'trim_palette';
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

        markArmorChoice(list, selectedArmorPalette ? item : null);
        updateArmorInfo();
        applyArmorSelection();
      }
    );

    list.appendChild(item);
  });

  if (!names.length) {
    list.innerHTML = '<div class="no-result-mini">متریالی پیدا نشد</div>';
  }
}

function makeArmorChoice(name, src, onClick) {
  var item = document.createElement('button');

  item.type = 'button';
  item.className = 'armor-item';
  item.setAttribute('data-name', name);
  item.setAttribute('aria-label', name);

  var img = document.createElement('img');

  img.src = src;
  img.alt = name;
  img.title = name;

  item.appendChild(img);
  item.addEventListener('click', onClick);

  return item;
}

function markArmorChoice(list, selected) {
  Array.prototype.forEach.call(
    list.querySelectorAll('.armor-item'),
    function(item) {
      item.classList.toggle('selected', item === selected);
    }
  );
}

function loadArmorImage(url) {
  return new Promise(function(resolve, reject) {
    if (!url) return resolve(null);

    var image = new Image();

    image.onload = function() {
      resolve(image);
    };

    image.onerror = function() {
      reject(new Error('یکی از تکسچرها قابل خواندن نیست'));
    };

    image.src = url;
  });
}

function compositeArmorTexture(baseUrl, trimUrl, paletteUrl) {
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

    var canvas = document.createElement('canvas');

    canvas.width = width;
    canvas.height = height;

    var ctx = canvas.getContext('2d', {
      willReadFrequently: true
    });

    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(base, 0, 0);

    if (trim && palette) {
      var trimCanvas = document.createElement('canvas');

      trimCanvas.width = width;
      trimCanvas.height = height;

      var trimCtx = trimCanvas.getContext('2d', {
        willReadFrequently: true
      });

      trimCtx.imageSmoothingEnabled = false;
      trimCtx.drawImage(trim, 0, 0, width, height);

      var baseData = ctx.getImageData(0, 0, width, height);
      var maskData = trimCtx.getImageData(0, 0, width, height);

      var paletteCanvas = document.createElement('canvas');

      paletteCanvas.width = 8;
      paletteCanvas.height = 1;

      var paletteCtx = paletteCanvas.getContext('2d', {
        willReadFrequently: true
      });

      paletteCtx.drawImage(palette, 0, 0, 8, 1);

      var paletteData = paletteCtx.getImageData(
        0, 0, 8, 1
      ).data;

      for (var i = 0; i < baseData.data.length; i += 4) {
        var alpha = maskData.data[i + 3];

        if (!alpha) continue;

        var gray = Math.round(
          (
            maskData.data[i] +
            maskData.data[i + 1] +
            maskData.data[i + 2]
          ) / 3
        );

        var paletteIndex = Math.max(
          0,
          Math.min(7, Math.round((224 - gray) / 32))
        );

        var p = paletteIndex * 4;
        var mix = alpha / 255;

        baseData.data[i] = Math.round(
          baseData.data[i] * (1 - mix) +
          paletteData[p] * mix
        );

        baseData.data[i + 1] = Math.round(
          baseData.data[i + 1] * (1 - mix) +
          paletteData[p + 1] * mix
        );

        baseData.data[i + 2] = Math.round(
          baseData.data[i + 2] * (1 - mix) +
          paletteData[p + 2] * mix
        );

        baseData.data[i + 3] = Math.max(
          baseData.data[i + 3],
          alpha
        );
      }

      ctx.putImageData(baseData, 0, 0);
    }

    return canvas;
  });
}

function canvasToBlob(canvas) {
  return new Promise(function(resolve, reject) {
    canvas.toBlob(function(blob) {
      if (blob) {
        resolve(blob);
      } else {
        reject(new Error('ساخت PNG ناموفق بود'));
      }
    }, 'image/png');
  });
}

var armorApplyToken = 0;

function applyArmorSelection() {
  var button = armorEl('armorDlBtn');

  if (button) {
    button.disabled = !selectedArmorBase;
  }

  if (!selectedArmorBase) {
    updateArmorStatus('اول یک آرمور پایه انتخاب کن');
    return;
  }

  if (!armorZipLoaded) return;

  var token = ++armorApplyToken;

  updateArmorStatus('در حال ساخت پیش‌نمایش تکسچر...');

  var mainBase = armorBaseText

// ===== Nova Armor Rig - Final Texture Loading Fix =====

var ARMOR_ZIP_URL = 'https://novagr4phic.github.io/Nova-rigging/armors_textures.zip';
var ARMOR_GLTF_URL = 'https://novagr4phic.github.io/Nova-rigging/Di_armor.gltf';

var armorBaseTextures = {};
var armorTrimTextures = {};
var armorPaletteTextures = {};
var armorObjectUrls = [];
var armorZipLoaded = false;
var armorZipLoading = false;
var armorViewerStarted = false;
var armorGltfLoaded = false;

var armorScene, armorCamera, armorRenderer, armorControls;
var armorMesh = null;
var armorMaterialSlots = {};
var armorCurrentBox = null;
var currentArmorScale = 1;
var selectedArmorBase = null;
var selectedArmorTrim = null;
var selectedArmorPalette = null;
var armorRenderFrame = null;

function armorEl(id) {
  return document.getElementById(id);
}

function loadArmorTextures() {
  if (armorZipLoading || armorZipLoaded) return;

  armorZipLoading = true;
  updateArmorStatus('در حال بارگذاری تکسچرهای آرمور...');

  function clearArmorTextures() {
    armorObjectUrls.forEach(function(url) {
      URL.revokeObjectURL(url);
    });

    armorObjectUrls = [];
    armorBaseTextures = {};
    armorTrimTextures = {};
    armorPaletteTextures = {};
  }

  function storeArmorTexture(path, blob) {
    var parts = path.split('/');
    var folder = parts[parts.length - 2];
    var filename = parts[parts.length - 1].replace(/\.png$/i, '');

    var url = URL.createObjectURL(blob);
    armorObjectUrls.push(url);

    if (folder === 'armors') {
      armorBaseTextures[filename] = url;
    } else if (folder === 'trims') {
      armorTrimTextures[filename] = url;
    } else if (folder === 'color pallets') {
      armorPaletteTextures[filename] = url;
    }
  }

  function validateArmorTextures() {
    var baseCount = Object.keys(armorBaseTextures).filter(function(name) {
      return /_1$/.test(name);
    }).length;

    var trimCount = Object.keys(armorTrimTextures).length;
    var paletteCount = Object.keys(armorPaletteTextures).length;

    if (baseCount < 8 || trimCount < 36 || paletteCount < 17) {
      throw new Error(
        'فایل‌های تکسچر ناقص دریافت شدند (آرمور: ' +
        baseCount + '، تریم: ' + trimCount +
        '، متریال: ' + paletteCount + ')'
      );
    }
  }

  function finishArmorLoading() {
    validateArmorTextures();

    armorZipLoaded = true;
    armorZipLoading = false;

    renderArmorBaseList();
    renderArmorTrimList();
    renderArmorPaletteList();

    updateArmorStatus('آرمور، تریم و متریال رو انتخاب کن');

    if (armorViewerStarted) {
      loadArmorGltf();
    }
  }

  function loadIndividualTextures() {
    var base = new URL('.', ARMOR_ZIP_URL).href;

    var files = [
      'armors_textures/armors/chain_1.png',
      'armors_textures/armors/chain_2.png',
      'armors_textures/armors/chainmail_baby.png',
      'armors_textures/armors/cloth_1.png',
      'armors_textures/armors/cloth_2.png',
      'armors_textures/armors/copper_1.png',
      'armors_textures/armors/copper_2.png',
      'armors_textures/armors/copper_baby.png',
      'armors_textures/armors/diamond_1.png',
      'armors_textures/armors/diamond_2.png',
      'armors_textures/armors/diamond_baby.png',
      'armors_textures/armors/elytra.png',
      'armors_textures/armors/gold_1.png',
      'armors_textures/armors/gold_2.png',
      'armors_textures/armors/gold_baby.png',
      'armors_textures/armors/iron_1.png',
      'armors_textures/armors/iron_2.png',
      'armors_textures/armors/iron_baby.png',
      'armors_textures/armors/netherite_1.png',
      'armors_textures/armors/netherite_2.png',
      'armors_textures/armors/netherite_baby.png',
      'armors_textures/armors/turtle_1.png',
      'armors_textures/armors/turtle_scute_baby.png',

      'armors_textures/color%20pallets/amethyst.png',
      'armors_textures/color%20pallets/copper.png',
      'armors_textures/color%20pallets/copper_darker.png',
      'armors_textures/color%20pallets/diamond.png',
      'armors_textures/color%20pallets/diamond_darker.png',
      'armors_textures/color%20pallets/emerald.png',
      'armors_textures/color%20pallets/gold.png',
      'armors_textures/color%20pallets/gold_darker.png',
      'armors_textures/color%20pallets/iron.png',
      'armors_textures/color%20pallets/iron_darker.png',
      'armors_textures/color%20pallets/lapis.png',
      'armors_textures/color%20pallets/netherite.png',
      'armors_textures/color%20pallets/netherite_darker.png',
      'armors_textures/color%20pallets/quartz.png',
      'armors_textures/color%20pallets/redstone.png',
      'armors_textures/color%20pallets/resin.png',
      'armors_textures/color%20pallets/trim_palette.png',

      'armors_textures/trims/bolt.png',
      'armors_textures/trims/bolt_leggings.png',
      'armors_textures/trims/coast.png',
      'armors_textures/trims/coast_leggings.png',
      'armors_textures/trims/dune.png',
      'armors_textures/trims/dune_leggings.png',
      'armors_textures/trims/eye.png',
      'armors_textures/trims/eye_leggings.png',
      'armors_textures/trims/flow.png',
      'armors_textures/trims/flow_leggings.png',
      'armors_textures/trims/host.png',
      'armors_textures/trims/host_leggings.png',
      'armors_textures/trims/raiser.png',
      'armors_textures/trims/raiser_leggings.png',
      'armors_textures/trims/rib.png',
      'armors_textures/trims/rib_leggings.png',
      'armors_textures/trims/sentry.png',
      'armors_textures/trims/sentry_leggings.png',
      'armors_textures/trims/shaper.png',
      'armors_textures/trims/shaper_leggings.png',
      'armors_textures/trims/silence.png',
      'armors_textures/trims/silence_leggings.png',
      'armors_textures/trims/snout.png',
      'armors_textures/trims/snout_leggings.png',
      'armors_textures/trims/spire.png',
      'armors_textures/trims/spire_leggings.png',
      'armors_textures/trims/tide.png',
      'armors_textures/trims/tide_leggings.png',
      'armors_textures/trims/vex.png',
      'armors_textures/trims/vex_leggings.png',
      'armors_textures/trims/ward.png',
      'armors_textures/trims/ward_leggings.png',
      'armors_textures/trims/wayfinder.png',
      'armors_textures/trims/wayfinder_leggings.png',
      'armors_textures/trims/wild.png',
      'armors_textures/trims/wild_leggings.png'
    ];

    var index = 0;

    function loadBatch() {
      var batch = files.slice(index, index + 8);
      index += 8;

      if (!batch.length) {
        return Promise.resolve();
      }

      return Promise.all(batch.map(function(path) {
        return fetch(base + path)
          .then(function(response) {
            if (!response.ok) {
              throw new Error(
                'دریافت تصویر ناموفق بود (' +
                response.status + '): ' + path
              );
            }

            return response.blob();
          })
          .then(function(blob) {
            storeArmorTexture(decodeURIComponent(path), blob);
          });
      })).then(loadBatch);
    }

    return loadBatch();
  }

  function loadZipTextures() {
    var ZipLibrary = window.JSZip ||
      (typeof JSZip !== 'undefined' ? JSZip : null);

    if (!ZipLibrary || typeof ZipLibrary.loadAsync !== 'function') {
      return Promise.reject(
        new Error('کتابخانه JSZip در دسترس نیست')
      );
    }

    return fetch(ARMOR_ZIP_URL)
      .then(function(response) {
        if (!response.ok) {
          throw new Error(
            'دانلود فایل ZIP ناموفق بود (' + response.status + ')'
          );
        }

        return response.blob();
      })
      .then(function(blob) {
        return ZipLibrary.loadAsync(blob);
      })
      .then(function(zip) {
        var jobs = [];

        zip.forEach(function(path, file) {
          if (file.dir || !/\.png$/i.test(path)) return;

          jobs.push(
            file.async('blob').then(function(blob) {
              storeArmorTexture(path, blob);
            })
          );
        });

        return Promise.all(jobs);
      })
      .then(validateArmorTextures);
  }

  loadZipTextures()
    .catch(function(error) {
      console.warn(
        'Armor ZIP loading failed; switching to direct PNG loading:',
        error
      );

      clearArmorTextures();
      updateArmorStatus('در حال بارگذاری مستقیم تکسچرهای آرمور...');

      return loadIndividualTextures();
    })
    .then(finishArmorLoading)
    .catch(function(error) {
      armorZipLoading = false;
      armorZipLoaded = false;

      console.error('Armor texture loading failed:', error);
      clearArmorTextures();

      [
        'armorBaseList',
        'armorTrimList',
        'armorPaletteList'
      ].forEach(function(id) {
        var list = armorEl(id);

        if (list) {
          list.innerHTML =
            '<div class="no-result-mini">بارگذاری ناموفق بود</div>';
        }
      });

      updateArmorStatus(
        'خطا در بارگذاری آرمور: ' +
        (error && error.message ? error.message : String(error))
      );
    });
}

function initArmorViewer() {
  armorViewerStarted = true;

  if (!armorZipLoaded) {
    loadArmorTextures();
  }

  if (!armorGltfLoaded && armorEl('armorViewer') && !armorRenderer) {
    loadArmorGltf();
  } else {
    resizeArmorViewer();
  }
}

window.initArmorViewer = initArmorViewer;

function loadArmorGltf() {
  var viewer = armorEl('armorViewer');

  if (!viewer || armorRenderer || !window.THREE) return;

  var width = Math.max(1, viewer.clientWidth);
  var height = Math.max(1, viewer.clientHeight);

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
  armorRenderer.outputEncoding = THREE.sRGBEncoding;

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
    new THREE.HemisphereLight(0xffffff, 0x594078, 1.15)
  );

  var keyLight = new THREE.DirectionalLight(0xffffff, 1.05);
  keyLight.position.set(4, 7, 5);
  armorScene.add(keyLight);

  var fillLight = new THREE.DirectionalLight(0xb78cff, 0.45);
  fillLight.position.set(-4, 1, -4);
  armorScene.add(fillLight);

  var loader = new THREE.GLTFLoader();

  loader.load(
    ARMOR_GLTF_URL,
    function(gltf) {
      armorMesh = gltf.scene;
      armorMesh.scale.setScalar(currentArmorScale);
      armorMesh.position.set(0, 0, 0);

      armorScene.add(armorMesh);

      armorMaterialSlots = {};

      armorMesh.traverse(function(object) {
        if (!object.isMesh) return;

        var materials = Array.isArray(object.material)
          ? object.material
          : [object.material];

        materials.forEach(function(material) {
          if (!material) return;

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
            var keys = Object.keys(armorMaterialSlots);
            materialIndex = keys.length ? Number(keys[0]) : 0;
          }

          if (!armorMaterialSlots[materialIndex]) {
            armorMaterialSlots[materialIndex] = [];
          }

          if (
            armorMaterialSlots[materialIndex].indexOf(material) === -1
          ) {
            armorMaterialSlots[materialIndex].push(material);
          }
        });
      });

      var bounds = new THREE.Box3().setFromObject(armorMesh);
      var center = bounds.getCenter(new THREE.Vector3());
      var size = bounds.getSize(new THREE.Vector3());

      var maxDim = Math.max(size.x, size.y, size.z) || 1;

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

      applyArmorSelection();

      updateArmorStatus(
        'مدل آرمور آماده است؛ یک آرمور انتخاب کن'
      );
    },
    undefined,
    function(error) {
      console.error('Armor GLTF load failed:', error);
      updateArmorStatus('خطا در بارگذاری مدل سه‌بعدی آرمور');
    }
  );

  function animate() {
    armorRenderFrame = requestAnimationFrame(animate);

    if (armorControls) {
      armorControls.update();
    }

    if (armorRenderer && armorScene && armorCamera) {
      armorRenderer.render(armorScene, armorCamera);
    }
  }

  animate();

  window.addEventListener('resize', resizeArmorViewer);
}

function resizeArmorViewer() {
  var viewer = armorEl('armorViewer');

  if (!viewer || !armorRenderer || !armorCamera) return;

  var width = Math.max(1, viewer.clientWidth);
  var height = Math.max(1, viewer.clientHeight);

  armorCamera.aspect = width / height;
  armorCamera.updateProjectionMatrix();

  armorRenderer.setSize(width, height);
}

function renderArmorBaseList() {
  var list = armorEl('armorBaseList');

  if (!list) return;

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
    list.innerHTML = '<div class="no-result-mini">تکسچری پیدا نشد</div>';
  }
}

function renderArmorTrimList() {
  var list = armorEl('armorTrimList');

  if (!list) return;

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

        markArmorChoice(list, selectedArmorTrim ? item : null);
        updateArmorInfo();
        applyArmorSelection();
      }
    );

    list.appendChild(item);
  });

  if (!names.length) {
    list.innerHTML = '<div class="no-result-mini">تریمی پیدا نشد</div>';
  }
}

function renderArmorPaletteList() {
  var list = armorEl('armorPaletteList');

  if (!list) return;

  var names = Object.keys(armorPaletteTextures)
    .filter(function(name) {
      return !/_darker$/.test(name) && name !== 'trim_palette';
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

        markArmorChoice(list, selectedArmorPalette ? item : null);
        updateArmorInfo();
        applyArmorSelection();
      }
    );

    list.appendChild(item);
  });

  if (!names.length) {
    list.innerHTML = '<div class="no-result-mini">متریالی پیدا نشد</div>';
  }
}

function makeArmorChoice(name, src, onClick) {
  var item = document.createElement('button');

  item.type = 'button';
  item.className = 'armor-item';
  item.setAttribute('data-name', name);
  item.setAttribute('aria-label', name);

  var img = document.createElement('img');

  img.src = src;
  img.alt = name;
  img.title = name;

  item.appendChild(img);
  item.addEventListener('click', onClick);

  return item;
}

function markArmorChoice(list, selected) {
  Array.prototype.forEach.call(
    list.querySelectorAll('.armor-item'),
    function(item) {
      item.classList.toggle('selected', item === selected);
    }
  );
}

function loadArmorImage(url) {
  return new Promise(function(resolve, reject) {
    if (!url) return resolve(null);

    var image = new Image();

    image.onload = function() {
      resolve(image);
    };

    image.onerror = function() {
      reject(new Error('یکی از تکسچرها قابل خواندن نیست'));
    };

    image.src = url;
  });
}

function compositeArmorTexture(baseUrl, trimUrl, paletteUrl) {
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

    var canvas = document.createElement('canvas');

    canvas.width = width;
    canvas.height = height;

    var ctx = canvas.getContext('2d', {
      willReadFrequently: true
    });

    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(base, 0, 0);

    if (trim && palette) {
      var trimCanvas = document.createElement('canvas');

      trimCanvas.width = width;
      trimCanvas.height = height;

      var trimCtx = trimCanvas.getContext('2d', {
        willReadFrequently: true
      });

      trimCtx.imageSmoothingEnabled = false;
      trimCtx.drawImage(trim, 0, 0, width, height);

      var baseData = ctx.getImageData(0, 0, width, height);
      var maskData = trimCtx.getImageData(0, 0, width, height);

      var paletteCanvas = document.createElement('canvas');

      paletteCanvas.width = 8;
      paletteCanvas.height = 1;

      var paletteCtx = paletteCanvas.getContext('2d', {
        willReadFrequently: true
      });

      paletteCtx.drawImage(palette, 0, 0, 8, 1);

      var paletteData = paletteCtx.getImageData(
        0, 0, 8, 1
      ).data;

      for (var i = 0; i < baseData.data.length; i += 4) {
        var alpha = maskData.data[i + 3];

        if (!alpha) continue;

        var gray = Math.round(
          (
            maskData.data[i] +
            maskData.data[i + 1] +
            maskData.data[i + 2]
          ) / 3
        );

        var paletteIndex = Math.max(
          0,
          Math.min(7, Math.round((224 - gray) / 32))
        );

        var p = paletteIndex * 4;
        var mix = alpha / 255;

        baseData.data[i] = Math.round(
          baseData.data[i] * (1 - mix) +
          paletteData[p] * mix
        );

        baseData.data[i + 1] = Math.round(
          baseData.data[i + 1] * (1 - mix) +
          paletteData[p + 1] * mix
        );

        baseData.data[i + 2] = Math.round(
          baseData.data[i + 2] * (1 - mix) +
          paletteData[p + 2] * mix
        );

        baseData.data[i + 3] = Math.max(
          baseData.data[i + 3],
          alpha
        );
      }

      ctx.putImageData(baseData, 0, 0);
    }

    return canvas;
  });
}

function canvasToBlob(canvas) {
  return new Promise(function(resolve, reject) {
    canvas.toBlob(function(blob) {
      if (blob) {
        resolve(blob);
      } else {
        reject(new Error('ساخت PNG ناموفق بود'));
      }
    }, 'image/png');
  });
}

var armorApplyToken = 0;

function applyArmorSelection() {
  var button = armorEl('armorDlBtn');

  if (button) {
    button.disabled = !selectedArmorBase;
  }

  if (!selectedArmorBase) {
    updateArmorStatus('اول یک آرمور پایه انتخاب کن');
    return;
  }

  if (!armorZipLoaded) return;

  var token = ++armorApplyToken;

  updateArmorStatus('در حال ساخت پیش‌نمایش تکسچر...');

  var mainBase = armorBaseText
