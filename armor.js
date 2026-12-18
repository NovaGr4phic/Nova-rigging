
// ===== Nova Armor Rig - repaired texture preview and export =====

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

  fetch(ARMOR_ZIP_URL)
    .then(function(response) {
      if (!response.ok) {
        throw new Error('دانلود فایل تکسچر ناموفق بود (' + response.status + ')');
      }
      return response.blob();
    })
    .then(function(blob) {
      return JSZip.loadAsync(blob);
    })
    .then(function(zip) {
      var jobs = [];

      zip.forEach(function(path, file) {
        if (file.dir || !/\.png$/i.test(path)) return;

        var parts = path.split('/');
        var folder = parts[parts.length - 2];
        var filename = parts[parts.length - 1].replace(/\.png$/i, '');

        jobs.push(
          file.async('blob').then(function(data) {
            var url = URL.createObjectURL(data);
            armorObjectUrls.push(url);

            if (folder === 'armors') {
              armorBaseTextures[filename] = url;
            } else if (folder === 'trims') {
              armorTrimTextures[filename] = url;
            } else if (folder === 'color pallets') {
              armorPaletteTextures[filename] = url;
            }
          })
        );
      });

      return Promise.all(jobs);
    })
    .then(function() {
      armorZipLoaded = true;
      armorZipLoading = false;

      renderArmorBaseList();
      renderArmorTrimList();
      renderArmorPaletteList();

      updateArmorStatus('آرمور، تریم و متریال رو انتخاب کن');

      if (armorViewerStarted) {
        loadArmorGltf();
      }
    })
    .catch(function(error) {
      armorZipLoading = false;
      console.error('Armor texture loading failed:', error);
      updateArmorStatus('خطا در بارگذاری تکسچرها: ' + error.message);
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

  var mainBase = armorBaseTextures[selectedArmorBase + '_1'];

  var legBase =
    armorBaseTextures[selectedArmorBase + '_2'] || mainBase;

  var mainTrim = selectedArmorTrim
    ? armorTrimTextures[selectedArmorTrim]
    : null;

  var legTrim = selectedArmorTrim
    ? armorTrimTextures[selectedArmorTrim + '_leggings']
    : null;

  var palette = selectedArmorPalette
    ? armorPaletteTextures[selectedArmorPalette]
    : null;

  Promise.all([
    compositeArmorTexture(mainBase, mainTrim, palette),
    compositeArmorTexture(legBase, legTrim, palette)
  ])
    .then(function(canvases) {
      if (token !== armorApplyToken) return;

      if (armorGltfLoaded) {
        replaceArmorMaterialMap(0, canvases[1]);
        replaceArmorMaterialMap(1, canvases[0]);
      }

      updateArmorStatus('پیش‌نمایش به‌روزرسانی شد');
    })
    .catch(function(error) {
      if (token !== armorApplyToken) return;

      console.error(error);

      updateArmorStatus(
        'خطا در ساخت پیش‌نمایش: ' + error.message
      );
    });
}

function replaceArmorMaterialMap(materialIndex, canvas) {
  var materials = armorMaterialSlots[materialIndex] || [];

  if (!materials.length) {
    console.warn('Armor material slot not found:', materialIndex);
    return;
  }

  var texture = new THREE.CanvasTexture(canvas);

  texture.flipY = false;
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestFilter;
  texture.generateMipmaps = false;
  texture.encoding = THREE.sRGBEncoding;

  materials.forEach(function(material) {
    if (material.map && material.map !== texture) {
      material.map.dispose();
    }

    material.map = texture;
    material.alphaTest = 0.05;
    material.transparent = false;
    material.side = THREE.DoubleSide;
    material.needsUpdate = true;
  });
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

function updateArmorStatus(message) {
  var status = armorEl('armorStatus');

  if (!status) return;

  status.textContent = message;
  status.classList.remove('active');
}

function downloadArmorRig() {
  if (!selectedArmorBase) {
    alert('اول یک آرمور پایه انتخاب کن!');
    return;
  }

  var button = armorEl('armorDlBtn');

  if (button) {
    button.disabled = true;
  }

  updateArmorStatus('در حال آماده‌سازی فایل‌های خروجی...');

  var mainBase = armorBaseTextures[selectedArmorBase + '_1'];

  var legBase =
    armorBaseTextures[selectedArmorBase + '_2'] || mainBase;

  var mainTrim = selectedArmorTrim
    ? armorTrimTextures[selectedArmorTrim]
    : null;

  var legTrim = selectedArmorTrim
    ? armorTrimTextures[selectedArmorTrim + '_leggings']
    : null;

  var palette = selectedArmorPalette
    ? armorPaletteTextures[selectedArmorPalette]
    : null;

  Promise.all([
    compositeArmorTexture(mainBase, mainTrim, palette),
    compositeArmorTexture(legBase, legTrim, palette)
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
            throw new Error('دانلود مدل GLTF ناموفق بود');
          }

          return response.json();
        })
        .then(function(gltf) {
          if (!gltf.images || gltf.images.length < 2) {
            throw new Error(
              'ساختار تکسچرهای مدل GLTF معتبر نیست'
            );
          }

          gltf.images[0].uri = 'texture_leggings.png';
          gltf.images[0].mimeType = 'image/png';

          gltf.images[1].uri = 'texture_main.png';
          gltf.images[1].mimeType = 'image/png';

          var zip = new JSZip();

          zip.file('model.gltf', JSON.stringify(gltf));
          zip.file('texture_main.png', blobs[0]);
          zip.file('texture_leggings.png', blobs[1]);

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
        'nova-rigs-' + selectedArmorBase + '-armor.zip';

      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();

      setTimeout(function() {
        URL.revokeObjectURL(url);
      }, 2000);

      updateArmorStatus('فایل ZIP آرمور آماده و دانلود شد');
    })
    .catch(function(error) {
      console.error('Armor export failed:', error);

      updateArmorStatus(
        'خطا در خروجی گرفتن: ' + error.message
      );

      alert('خطا در ساخت ZIP: ' + error.message);
    })
    .finally(function() {
      if (button) {
        button.disabled = !selectedArmorBase;
      }
    });
}

function resetArmor() {
  selectedArmorBase = null;
  selectedArmorTrim = null;
  selectedArmorPalette = null;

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
  applyArmorSelection();
}

function setupArmorScale() {
  var slider = armorEl('armorScale');
  var value = armorEl('asv');

  if (!slider) return;

  slider.addEventListener('input', function() {
    currentArmorScale = Math.max(
      0.1,
      parseFloat(slider.value) || 1
    );

    if (value) {
      value.textContent = currentArmorScale.toFixed(1);
    }

    if (armorMesh) {
      armorMesh.scale.setScalar(currentArmorScale);
    }
  });
}


function setupArmorButtons() {
  var download = armorEl('armorDlBtn');
  var reset = armorEl('armorResetBtn');
  var resetView = armorEl('armorResetViewBtn');

  if (download) {
    download.addEventListener('click', downloadArmorRig);
  }

  if (reset) {
    reset.addEventListener('click', resetArmor);
  }

  if (resetView) {
    resetView.addEventListener('click', function() {
      if (!armorCurrentBox || !armorCamera || !armorControls) {
        return;
      }

      var center = armorCurrentBox.center;
      var distance = armorCurrentBox.maxDim * 1.8;

      armorCamera.position.set(
        center.x + distance,
        center.y + distance * 0.45,
        center.z + distance
      );

      armorControls.target.copy(center);
      armorControls.update();
    });
  }
}

setupArmorScale();
setupArmorButtons();
loadArmorTextures();

window.addEventListener('beforeunload', function() {
  armorObjectUrls.forEach(function(url) {
    URL.revokeObjectURL(url);
  });

  if (armorRenderFrame) {
    cancelAnimationFrame(armorRenderFrame);
  }
});
