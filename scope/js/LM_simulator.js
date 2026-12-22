/* LM simulator javascript functions    

Created  by Andres Vasquez for Microscopy Australia - https://micro.org.au
  —— https://www.andresvasquez.net ——
copyright:This work is licensed under a Creative Commons Attribution 4.0 International License.

************************************************************************/
var canvas_l = document.querySelector("#canvas-left");
var ctx_l = canvas_l.getContext("2d");
var canvas_r = document.querySelector("#canvas-right");
var ctx_r = canvas_r.getContext("2d");
var canvas_f = document.querySelector("#canvas-float");
var ctx_f = canvas_f.getContext("2d");
var smlm_canvas_l = document.getElementById("smlm-canvas-left");
var smlm_ctx_l = smlm_canvas_l.getContext("2d");
var smlm_canvas_r = document.getElementById("smlm-canvas-right");
var smlm_ctx_r = smlm_canvas_r.getContext("2d");
var sted_canvas_l = document.querySelector("#sted-canvas-left");
var sted_ctx_l = sted_canvas_l.getContext("2d");
var dic_phase_canvas = document.querySelector("#dic-canvas");
var dic_phase_ctx = dic_phase_canvas.getContext("2d");
var bufferC_LM_01 = document.createElement("canvas");
var bufferCtx_LM_01 = bufferC_LM_01.getContext("2d");
var bufferC_LM_02 = document.createElement("canvas");
var bufferCtx_LM_02 = bufferC_LM_02.getContext("2d");
var lightPath = document.getElementById("svg-dd-sample");
var conf_lightPath = document.getElementById("conf-svg");
var smlm_lightPath = document.getElementById("smlm-svg");
var sted_lightPath = document.getElementById("sted-svg");
var diaphragm = document.getElementById("diaphragm");
var diaphragm_penta = document.getElementById("diaphragm-penta");
var diaphg_fx = document.getElementById("diaphg-blur");
var z_vid = document.getElementById("zstacks-video");
var sted_lightpath_imgName = "images/simulator/LM/micrographs/sted/stedoff-path.jpg"; // Replace with the name you want to give to the downloaded file

// ======================= preload sets vars ======================== //
var applicationStarted = false;
var ongoingPromises = {};
var promise_fullfilled_num = 0;
var promises_total = 110;
var sprites = [];
// =======================  END END  ==================== //
var diaphg_scale = 0;
var diaphg_blur = 0;
var diaphg_x = 100;
var diaphg_y = -100;
var uncentered_diaphg_x = -5;
var uncentered_diaphg_y = -5;
var _w;
var LUT_bool = false;
var rgb_filter = "RFP";
var rgb_sprite10x = 6;
var rgb_sprite40x = 21;
var rgb_sprite10x_lut = 7;
var rgb_sprite40x_lut = 25;

var stedExc = NaN;
var stedLaser = 0;
var autoscale_bool = 0;
var LUT_bool = 0;
var Laccum_bool = NaN;
var temp_Laccum_bool = 0;
var temp_stedExc = 1;
var temp_stedLaser = 3;

var compareL_191;
var compareR_191;
var compareL_196;
var compareR_196;
var compareL_201;
var compareR_201;

var w_h = 512;
var displayed_img;
var displayed_img_r;
var displayed_img_f;
var idata = ctx_l.createImageData(w_h, w_h);
var tvCounter = 2;
var fRate = 6;
var rasterEffect;
var rasterEffect_r;
var rasterEffect_f;
var rasterZoomEffect;
var parrays_bool = false;
var save_w_h = 1024;
var smlm_laser_percent = ["0%", "1%", "10%", "100%"];
var currentImg = 0;
var smlm_size_bol = false;
var smlm_exposure_bol = false;
var smlm_data_ch1 = [{
    c: smlm_canvas_l,
    ctx: smlm_ctx_l,
    swidth: 512,
    sheight: 512,
    bufferC: bufferC_LM_01,
    bufferCtx: bufferCtx_LM_01
}];
var smlm_displayed_img;
var smlm_displayed_img_143;
var smlm_drift_bol = false;
var smlm_drift_switch = 0;

var current_dic;
var popup_exposure_bright_val = 0;
var dic_max_exposure = 150;
var dic_true_bright = 37;
var modes_bright_val = 25;
var modes_storaged_bright_val = {};
// var dic_phase_storaged_focus_val = {};
var dic_max_bright = 130;
var new_dic_max_bright = 100;

var dic_true_focus = 63;
var dic_phase_focus_val = 52;
var dic_max_pxblur = 20;

var dic_rotation1 = [];


var gray_ring_radius;
var phase_lineW;
var rings_incrementX = 0;
var rings_incrementY = 0;
var phase_ring_in_focus = 55;
// Generate a random percentage between 60 and 100
var phase_randomPercentage = (60 + Math.random() * 40) / 100;
var phase_angleRad = Math.random() * 2 * Math.PI;
var white_ring_originX;
var white_ring_originY;

var polar_rock_bool = undefined;

canvas_l.width = w_h;
canvas_l.height = w_h;
canvas_r.width = w_h;
canvas_r.height = w_h;
canvas_f.width = w_h;
canvas_f.height = w_h;
sted_canvas_l.width = w_h;
sted_canvas_l.height = w_h;
smlm_canvas_l.width = w_h;
smlm_canvas_l.height = w_h;
smlm_canvas_r.width = w_h;
smlm_canvas_r.height = w_h;
dic_phase_canvas.width = w_h;
dic_phase_canvas.height = w_h;
ctx_l.imageSmoothingEnabled = false;
ctx_r.imageSmoothingEnabled = false;
ctx_f.imageSmoothingEnabled = false;
smlm_ctx_l.imageSmoothingEnabled = false;
smlm_ctx_r.imageSmoothingEnabled = false;
// =======================  END END  ==================== //
// ======================= START ======================== //
// =======================  END END  ==================== //

// ======================= START ======================== //
for (let i = 0; i <= promises_total; i++) {
    sprites[i] = new Array();
}

const do_when_loaded = (max, str_id, images_arr) => {
    promise_fullfilled_num++;
    for (let i = 1; i <= max; i++) {
        images_arr[i - 1] = document.getElementById(`${str_id}_${i}`);
    }
    switch (promise_fullfilled_num) {
        case 1:
            if (localStorage.getItem('cookies')) {
                setConsent();
            } else {
                $('#cookies-modal').toggleClass('totally-hidden', false);
            }
            Loader.js("js/light_paths.js");
            i_promise_file(8, `images/simulator/LM/micrographs/10x_kidney_exposure_`, `bf_set02`, sprites[promise_fullfilled_num], "jpg");
            break;
        case 2:
            Loader.js("js/smlm_canvas_video.js");
            i_promise_file(4, `images/simulator/LM/micrographs/10x_kidney_LUT_`, `bf_set03`, sprites[promise_fullfilled_num], "jpg");
            break;
        case 3:
            i_promise_file(9, `images/simulator/LM/micrographs/40x_kidney_`, `bf_40xset01`, sprites[promise_fullfilled_num], "jpg");
            break;
        case 4:
            i_promise_file(12, `images/simulator/LM/micrographs/40x_kidney_exposure_`, `bf_40xset02`, sprites[promise_fullfilled_num], "jpg");
            break;
        case 5:
            i_promise_file(5, `images/simulator/LM/micrographs/40x_kidney_LUT_`, `bf_40xset03`, sprites[promise_fullfilled_num], "jpg");
            break;
        case 6:
            i_promise_file(13, `images/simulator/LM/micrographs/10x_rfp_`, `RFP_10x`, sprites[promise_fullfilled_num], "jpg");
            break;
        case 7:
            i_promise_file(13, `images/simulator/LM/micrographs/10x_rfp_LUT_`, `RFP_10x_lut`, sprites[promise_fullfilled_num], "jpg");
            break;
        case 8:
            i_promise_file(11, `images/simulator/LM/micrographs/40x_rfp_`, `RFP_40x`, sprites[promise_fullfilled_num], "jpg");
            break;
        case 9:
            i_promise_file(11, `images/simulator/LM/micrographs/40x_rfp_LUT_`, `RFP_40x_lut`, sprites[promise_fullfilled_num], "jpg");
            break;
        case 10:
            if (!applicationStarted) {
                applicationStarted = true;
                $("#modal-loading").toggleClass("totally-hidden", true);
                conf_lightPath.innerHTML = confocal_lightpath;
                smlm_lightPath.innerHTML = smlm_lightpath;
                sted_lightPath.innerHTML = sted_lightpath.replace(/@import[^;]+;/g,'');
            }
            break;
        default:
    }
}

// ======================= START ======================== //
const i_promise_file = (max, path_str, id_str, arr, extension) => {
    // generate a unique identifier for each operation
    const operationId = `${max}_${path_str}_${id_str}_${extension}`;

    // check if operation has already been performed
    if (ongoingPromises[operationId]) {
        console.log("Operation has already been performed, won't start a new one");
        // Hide the loading popup
        $("#modal-loading").toggleClass("totally-hidden", true);
        return;
    }

    // mark operation as ongoing
    ongoingPromises[operationId] = true;

    let data_promises = [];
    for (let i = 1; i <= max; i++) {
        var promise;
        extension == "mp4" ? promise = Loader.mp4(`${path_str}${i}.${extension}`, `${id_str}_${i}`) : promise = Loader.jpg(`${path_str}${i}.${extension}`, `${id_str}_${i}`);
        data_promises.push(promise);
    }
    return Promise.all(data_promises).then(messages => {
        // Hide the loading popup
        // $("#modal-loading").toggleClass("totally-hidden", true);
        do_when_loaded(max, id_str, arr);
    }).catch(error => {
        console.error("Rejected!", error);
    });
}
// =======================  END END  ==================== //

i_promise_file(12, `images/simulator/LM/micrographs/10x_kidney_`, `bf_set01`, sprites[promise_fullfilled_num], "jpg");
// =======================  END END  ==================== //

// ======================= START ======================== //

const load_fluo_img = () => {
    // Show the loading popup
    $("#modal-loading").toggleClass("totally-hidden", false);
    let promises = [

        i_promise_file(22, `images/simulator/LM/micrographs/confocal_`, `visualising`, sprites[10], "jpg"),
        i_promise_file(40, `images/simulator/LM/micrographs/objective_`, `objective_img`, sprites[11], "jpg"),
        i_promise_file(5, `images/simulator/LM/micrographs/pinhole_`, `pinhole_img`, sprites[12], "jpg"),
        i_promise_file(3, `images/simulator/LM/micrographs/pixeldwell_`, `pixeldwell_img`, sprites[13], "jpg"),
        i_promise_file(5, `images/simulator/LM/micrographs/pixelarrays_`, `pixelarrays_img`, sprites[14], "jpg"),
        i_promise_file(8, `images/simulator/LM/micrographs/multichannel_`, `multichannel_img`, sprites[15], "jpg"),
        i_promise_file(20, `images/simulator/LM/micrographs/zstacks_`, `zstacks_img`, sprites[16], "jpg"),
        i_promise_file(20, `images/simulator/LM/micrographs/zstacks_LUT_`, `zstacks_LUT_img`, sprites[17], "jpg"),
        i_promise_file(13, `images/simulator/LM/micrographs/10x_gfp_`, `GFP_10x`, sprites[18], "jpg"),
        i_promise_file(13, `images/simulator/LM/micrographs/10x_dapi_`, `DAPI_10x`, sprites[19], "jpg"),
        i_promise_file(11, `images/simulator/LM/micrographs/40x_gfp_`, `GFP_40x`, sprites[20], "jpg"),
        i_promise_file(11, `images/simulator/LM/micrographs/40x_dapi_`, `DAPI_40x`, sprites[21], "jpg"),
        i_promise_file(13, `images/simulator/LM/micrographs/10x_gfp_LUT_`, `GFP_10x_lut`, sprites[22], "jpg"),
        i_promise_file(13, `images/simulator/LM/micrographs/10x_dapi_LUT_`, `DAPI_10x_lut`, sprites[23], "jpg"),
        i_promise_file(11, `images/simulator/LM/micrographs/40x_gfp_LUT_`, `GFP_40x_lut`, sprites[24], "jpg"),
        i_promise_file(11, `images/simulator/LM/micrographs/40x_dapi_LUT_`, `DAPI_40x_lut`, sprites[25], "jpg")
    ];

    Promise.all(promises)
        .then(() => {
            // All promises are resolved successfully
            $("#modal-loading").toggleClass("totally-hidden", true);
        })
        .catch((error) => {
            // One or more promises failed
            console.error(error);
        });
}

const load_conf_img = () => {
    // Show the loading popup
    $("#modal-loading").toggleClass("totally-hidden", false);
    let promises = [
        i_promise_file(6, `images/simulator/LM/micrographs/confocal/conf_common_`, `conf_common`, sprites[26], "jpg"),
        i_promise_file(7, `images/simulator/LM/micrographs/confocal/visualising_1_`, `visualising_1`, sprites[27], "jpg"),
        i_promise_file(9, `images/simulator/LM/micrographs/confocal/visualising_2_`, `visualising_2`, sprites[28], "jpg"),
        i_promise_file(7, `images/simulator/LM/micrographs/confocal/visualising_3_`, `visualising_3`, sprites[29], "jpg"),
        i_promise_file(20, `images/simulator/LM/micrographs/confocal/objective_1_`, `objective_1`, sprites[30], "jpg"),
        i_promise_file(9, `images/simulator/LM/micrographs/confocal/objective_2_`, `objective_2`, sprites[31], "jpg"),
        i_promise_file(12, `images/simulator/LM/micrographs/confocal/objective_3_`, `objective_3`, sprites[32], "jpg"),
        i_promise_file(13, `images/simulator/LM/micrographs/confocal/objective_4_`, `objective_4`, sprites[33], "jpg"),
        i_promise_file(6, `images/simulator/LM/micrographs/confocal/pinhole_1_`, `pinhole_1`, sprites[34], "jpg"),
        i_promise_file(6, `images/simulator/LM/micrographs/confocal/dwell_1_`, `dwell_1`, sprites[35], "jpg"),
        i_promise_file(7, `images/simulator/LM/micrographs/confocal/parrays_1_`, `parrays_1`, sprites[36], "jpg"),
        i_promise_file(8, `images/simulator/LM/micrographs/confocal/mchannel_1_`, `mchannel_1`, sprites[37], "jpg"),
        i_promise_file(210, `images/simulator/LM/micrographs/confocal/zstack_1/zstack_1_`, `zstack_1`, sprites[38], "jpg"),
        i_promise_file(31, `images/simulator/LM/micrographs/confocal/zstack_2/zstack_2_`, `zstack_2`, sprites[39], "jpg"),
        i_promise_file(31, `images/simulator/LM/micrographs/confocal/zstack_3/zstack_3_`, `zstack_3`, sprites[40], "jpg"),
        i_promise_file(31, `images/simulator/LM/micrographs/confocal/zstack_4/zstack_4_`, `zstack_4`, sprites[41], "jpg"),
        i_promise_file(3, `images/simulator/LM/micrographs/confocal/zstack_`, `zstack_video`, sprites[106], "mp4")
    ];

    Promise.all(promises)
        .then(() => {
            // All promises are resolved successfully
            $("#modal-loading").toggleClass("totally-hidden", true);
        })
        .catch((error) => {
            // One or more promises failed
            console.error(error);
        });
}

const load_smlm_img = () => {
    $("#modal-loading").toggleClass("totally-hidden", false);
    let video_smlm_promise = i_promise_file(8, `images/simulator/LM/micrographs/smlm/smlm_10_`, `smlm_10`, sprites[107], "mp4");
    let promises = [
        i_promise_file(5, `images/simulator/LM/micrographs/smlm/smlm_1_`, `smlm_1`, sprites[42], "jpg"),
        i_promise_file(5, `images/simulator/LM/micrographs/smlm/smlm_2_`, `smlm_2`, sprites[43], "jpg"),
        i_promise_file(5, `images/simulator/LM/micrographs/smlm/smlm_3_`, `smlm_3`, sprites[44], "jpg"),
        i_promise_file(5, `images/simulator/LM/micrographs/smlm/smlm_4_1_`, `smlm_4_1`, sprites[45], "jpg"),
        i_promise_file(5, `images/simulator/LM/micrographs/smlm/smlm_4_2_`, `smlm_4_2`, sprites[46], "jpg"),
        i_promise_file(5, `images/simulator/LM/micrographs/smlm/smlm_4_3_`, `smlm_4_3`, sprites[47], "jpg"),
        i_promise_file(5, `images/simulator/LM/micrographs/smlm/smlm_4_4_`, `smlm_4_4`, sprites[48], "jpg"),
        i_promise_file(5, `images/simulator/LM/micrographs/smlm/smlm_4_5_`, `smlm_4_5`, sprites[49], "jpg"),
        i_promise_file(5, `images/simulator/LM/micrographs/smlm/smlm_4_6_`, `smlm_4_6`, sprites[50], "jpg"),
        i_promise_file(5, `images/simulator/LM/micrographs/smlm/smlm_4_7_`, `smlm_4_7`, sprites[51], "jpg"),
        i_promise_file(5, `images/simulator/LM/micrographs/smlm/smlm_4_8_`, `smlm_4_8`, sprites[52], "jpg"),
        i_promise_file(5, `images/simulator/LM/micrographs/smlm/smlm_4_9_`, `smlm_4_9`, sprites[53], "jpg"),
        i_promise_file(5, `images/simulator/LM/micrographs/smlm/smlm_4_10_`, `smlm_4_10`, sprites[54], "jpg"),
        i_promise_file(5, `images/simulator/LM/micrographs/smlm/smlm_4_11_`, `smlm_4_11`, sprites[55], "jpg"),
        i_promise_file(5, `images/simulator/LM/micrographs/smlm/smlm_5_1_`, `smlm_5_1`, sprites[56], "jpg"),
        i_promise_file(5, `images/simulator/LM/micrographs/smlm/smlm_5_2_`, `smlm_5_2`, sprites[57], "jpg"),
        i_promise_file(5, `images/simulator/LM/micrographs/smlm/smlm_5_3_`, `smlm_5_3`, sprites[58], "jpg"),
        i_promise_file(5, `images/simulator/LM/micrographs/smlm/smlm_5_4_`, `smlm_5_4`, sprites[59], "jpg"),
        i_promise_file(5, `images/simulator/LM/micrographs/smlm/smlm_5_5_`, `smlm_5_5`, sprites[60], "jpg"),
        i_promise_file(5, `images/simulator/LM/micrographs/smlm/smlm_5_6_`, `smlm_5_6`, sprites[61], "jpg"),
        i_promise_file(5, `images/simulator/LM/micrographs/smlm/smlm_5_7_`, `smlm_5_7`, sprites[62], "jpg"),
        i_promise_file(5, `images/simulator/LM/micrographs/smlm/smlm_5_8_`, `smlm_5_8`, sprites[63], "jpg"),
        i_promise_file(5, `images/simulator/LM/micrographs/smlm/smlm_5_9_`, `smlm_5_9`, sprites[64], "jpg"),
        i_promise_file(5, `images/simulator/LM/micrographs/smlm/smlm_6_1_`, `smlm_6_1`, sprites[65], "jpg"),
        i_promise_file(5, `images/simulator/LM/micrographs/smlm/smlm_6_2_`, `smlm_6_2`, sprites[66], "jpg"),
        i_promise_file(5, `images/simulator/LM/micrographs/smlm/smlm_6_3_`, `smlm_6_3`, sprites[67], "jpg"),
        i_promise_file(5, `images/simulator/LM/micrographs/smlm/smlm_6_4_`, `smlm_6_4`, sprites[68], "jpg"),
        i_promise_file(5, `images/simulator/LM/micrographs/smlm/smlm_7_1_`, `smlm_7_1`, sprites[69], "jpg"),
        i_promise_file(5, `images/simulator/LM/micrographs/smlm/smlm_7_2_`, `smlm_7_2`, sprites[70], "jpg"),
        i_promise_file(5, `images/simulator/LM/micrographs/smlm/smlm_7_3_`, `smlm_7_3`, sprites[71], "jpg"),
        i_promise_file(5, `images/simulator/LM/micrographs/smlm/smlm_7_4_`, `smlm_7_4`, sprites[72], "jpg"),
        i_promise_file(5, `images/simulator/LM/micrographs/smlm/smlm_7_5_`, `smlm_7_5`, sprites[73], "jpg"),
        i_promise_file(5, `images/simulator/LM/micrographs/smlm/smlm_7_6_`, `smlm_7_6`, sprites[74], "jpg"),
        i_promise_file(5, `images/simulator/LM/micrographs/smlm/smlm_7_7_`, `smlm_7_7`, sprites[75], "jpg"),
        i_promise_file(5, `images/simulator/LM/micrographs/smlm/smlm_7_8_`, `smlm_7_8`, sprites[76], "jpg"),
        i_promise_file(5, `images/simulator/LM/micrographs/smlm/smlm_7_9_`, `smlm_7_9`, sprites[77], "jpg"),
        i_promise_file(5, `images/simulator/LM/micrographs/smlm/smlm_8_1_`, `smlm_8_1`, sprites[78], "jpg"),
        i_promise_file(5, `images/simulator/LM/micrographs/smlm/smlm_8_2_`, `smlm_8_2`, sprites[79], "jpg"),
        i_promise_file(5, `images/simulator/LM/micrographs/smlm/smlm_8_3_`, `smlm_8_3`, sprites[80], "jpg"),
        i_promise_file(5, `images/simulator/LM/micrographs/smlm/smlm_8_4_`, `smlm_8_4`, sprites[81], "jpg"),
        i_promise_file(5, `images/simulator/LM/micrographs/smlm/smlm_8_5_`, `smlm_8_5`, sprites[82], "jpg"),
        i_promise_file(5, `images/simulator/LM/micrographs/smlm/smlm_8_6_`, `smlm_8_6`, sprites[83], "jpg"),
        i_promise_file(5, `images/simulator/LM/micrographs/smlm/smlm_8_7_`, `smlm_8_7`, sprites[84], "jpg"),
        i_promise_file(5, `images/simulator/LM/micrographs/smlm/smlm_8_8_`, `smlm_8_8`, sprites[85], "jpg"),
        i_promise_file(5, `images/simulator/LM/micrographs/smlm/smlm_8_9_`, `smlm_8_9`, sprites[86], "jpg"),
        i_promise_file(5, `images/simulator/LM/micrographs/smlm/smlm_8_10_`, `smlm_8_10`, sprites[87], "jpg"),
        i_promise_file(5, `images/simulator/LM/micrographs/smlm/smlm_8_11_`, `smlm_8_11`, sprites[88], "jpg"),
        i_promise_file(5, `images/simulator/LM/micrographs/smlm/smlm_8_12_`, `smlm_8_12`, sprites[89], "jpg"),
        i_promise_file(10, `images/simulator/LM/micrographs/smlm/smlm_8_13_`, `smlm_8_13`, sprites[90], "jpg"),
        i_promise_file(10, `images/simulator/LM/micrographs/smlm/smlm_8_14_`, `smlm_8_14`, sprites[91], "jpg"),
        i_promise_file(10, `images/simulator/LM/micrographs/smlm/smlm_8_15_`, `smlm_8_15`, sprites[92], "jpg"),
        i_promise_file(10, `images/simulator/LM/micrographs/smlm/smlm_8_16_`, `smlm_8_16`, sprites[93], "jpg"),
        i_promise_file(10, `images/simulator/LM/micrographs/smlm/smlm_8_17_`, `smlm_8_17`, sprites[94], "jpg"),
        i_promise_file(1, `images/simulator/LM/micrographs/smlm/smlm_9_`, `smlm_9`, sprites[95], "jpg"),
        i_promise_file(12, `images/simulator/LM/micrographs/smlm/smlm_11_`, `smlm_11`, sprites[96], "jpg"),
        i_promise_file(5, `images/simulator/LM/micrographs/smlm/smlm_13_`, `smlm_13`, sprites[97], "jpg"),
        i_promise_file(1, `images/simulator/LM/micrographs/smlm/smlm_14_`, `smlm_14`, sprites[98], "jpg"),
        i_promise_file(12, `images/simulator/LM/micrographs/smlm/smlm_15_`, `smlm_15`, sprites[99], "jpg"),
        i_promise_file(5, `images/simulator/LM/micrographs/smlm/smlm_17_`, `smlm_17`, sprites[100], "jpg"),
        i_promise_file(4, `images/simulator/LM/micrographs/smlm/smlm_18_`, `smlm_18`, sprites[101], "jpg"),
        i_promise_file(8, `images/simulator/LM/micrographs/smlm/smlm_10_`, `smlm_10jpg`, sprites[102], "jpg"),
        video_smlm_promise
    ];

    if (video_smlm_promise) {
        video_smlm_promise.then(() => {
            console.log("Promise 1 has been fulfilled");
            canvas_video_l = document.getElementById("smlm_10_1");
            canvas_video_137_r = document.getElementById("smlm_10_2");
            canvas_video_142_r = document.getElementById("smlm_10_4");
            canvas_video_147_r = document.getElementById("smlm_10_6");
            canvas_video_152_r = document.getElementById("smlm_10_8");
            resetCanvasVideo();
        });
    }

    Promise.all(promises)
        .then(() => {
            // All promises are resolved successfully
            $("#modal-loading").toggleClass("totally-hidden", true);
        })
        .catch((error) => {
            // One or more promises failed
            console.error(error);
        });
}

const load_sted_img = () => {
    // Show the loading popup
    $("#modal-loading").toggleClass("totally-hidden", false);
    let promises = [
        i_promise_file(95, `images/simulator/LM/micrographs/sted/sted_`, `sted`, sprites[103], "jpg")
    ];

    Promise.all(promises)
        .then(() => {
            // All promises are resolved successfully
            $("#modal-loading").toggleClass("totally-hidden", true);
        })
        .catch((error) => {
            // One or more promises failed
            console.error(error);
        });
}

const load_dic_img = () => {
    // Show the loading popup
    $("#modal-loading").toggleClass("totally-hidden", false);
    let promises = [
        i_promise_file(39, `images/simulator/LM/micrographs/dic/dic_`, `dic`, sprites[104], "jpg")
    ];

    Promise.all(promises)
        .then(() => {
            // All promises are resolved successfully
            $("#modal-loading").toggleClass("totally-hidden", true);
        })
        .catch((error) => {
            // One or more promises failed
            console.error(error);
        });
}

const load_phase_img = () => {
    // Show the loading popup
    $("#modal-loading").toggleClass("totally-hidden", false);
    let promises = [
        i_promise_file(5, `images/simulator/LM/micrographs/phase/phase_`, `phase`, sprites[105], "jpg")
    ];

    Promise.all(promises)
        .then(() => {
            // All promises are resolved successfully
            $("#modal-loading").toggleClass("totally-hidden", true);
        })
        .catch((error) => {
            // One or more promises failed
            console.error(error);
        });
}

const load_polar_img = () => {
    // Show the loading popup
    $("#modal-loading").toggleClass("totally-hidden", false);
    let promises = [
        i_promise_file(2, `images/simulator/LM/micrographs/polar/polar_cell_`, `polar_cell`, sprites[108], "jpg"),
        i_promise_file(20, `images/simulator/LM/micrographs/polar/polar_rock_`, `polar_rock`, sprites[109], "jpg")
    ];

    Promise.all(promises)
        .then(() => {
            // All promises are resolved successfully
            $("#modal-loading").toggleClass("totally-hidden", true);
        })
        .catch((error) => {
            // One or more promises failed
            console.error(error);
        });
}

const load_dark_img = () => {
    // Show the loading popup
    $("#modal-loading").toggleClass("totally-hidden", false);
    let promises = [
        i_promise_file(4, `images/simulator/LM/micrographs/dark/dark_`, `dark`, sprites[110], "jpg")
    ];

    Promise.all(promises)
        .then(() => {
            // All promises are resolved successfully
            $("#modal-loading").toggleClass("totally-hidden", true);
        })
        .catch((error) => {
            // One or more promises failed
            console.error(error);
        });
}
// =======================  END END  ==================== //

// ======================= START ======================== //
const bufferSizes = () => {
    bufferC_LM_01.width = canvas_l.width;
    bufferC_LM_01.height = canvas_l.height;
    bufferC_LM_02.width = canvas_r.width;
    bufferC_LM_02.height = canvas_r.height;
}
bufferSizes();
// =======================  END END  ==================== //

// ======================= START INSTRUCTIONS ======================== //
const display_instruction = () => {
    // if (LFM_step_num >= 262) console.log(`#bf-lintensity value= ${$("#bf-lintensity").slider("value")} -- modes_bright_val= ${modes_bright_val}`);
    // instruct_text = LFM_step_num + '. ' + eval('instruction_step_' + LFM_step_num);
    instruct_text = eval('instruction_step_' + LFM_step_num);
    if (LFM_step_num < 38 || LFM_step_num > 202) {
        // if (LFM_step_num == 1) alert("Staging Polarised v0.1 from July 14");
        $("#bf-instructions-txt").fadeTo(100, 0, function () {
            $("#bf-instructions-txt").html(instruct_text);
            $("#instructions-modal").toggleClass("totally-hidden", true);
            $("#bf-instructions-txt").fadeTo(1000, 1);
        });
    } else {
        $("#modal-instructions-txt").fadeTo(100, 0, function () {
            $("#modal-instructions-txt").html(instruct_text);
            $("#instructions-modal").toggleClass("totally-hidden", false);
            $("#modal-instructions-txt").fadeTo(1000, 1);
        });
    }
};
// =======================  END END  ==================== //

// ======================= START ======================== //
const console_log = () => {
    console.log("CONSOLE_LOG FUN");
}
// ======================= END ======================== //
// ======================= START CHANGE MODE ======================== //
const modeCheck = (thisCheckbox) => {
    $('#bf-mid-img').removeAttr('src');
    let goNext;
    thisCheckbox.checked ? goNext = true : goNext = false;
    if (goNext) {
        localStorage.removeItem('Conf_start');
        $(".mode-available").prop("checked", false);
        $(".mode-available").css('cursor', 'pointer');
        switch (thisCheckbox.id) {
            case "bf-checkbox-up":
            case "bf-checkbox-conf":
            case "bf-checkbox-sted":
            case "bf-checkbox-smlm":
                set_microimgs_fun(0, 7, "#bf_set01_1");
                $("#bf-focus1").slider("option", "max", 60);
                diaphg_fx.setAttribute("stdDeviation", 1.5);
                LFM_step_num = 1;
                diapragm_pos_fn(90, -110, 10);
                $("#fluograph-modal").toggleClass("totally-hidden", true);
                $("#conf-svg-modal").toggleClass("totally-hidden", true);
                $("#smlm-svg-modal").toggleClass("totally-hidden", true);
                $(".lfm-modal").toggleClass("totally-hidden", true);
                $(".bf-checkbox").prop("checked", true);
                $(".bf-checkbox").css("cursor", "not-allowed");
                $("#exposure-to").html("8ms");
                close_all_modals();
                gtag("event", "level_start", {
                    "level_name": "BF mode begins - LFM simulator"
                  });
                break;
            case "fluo-checkbox-up":
            case "fluo-checkbox-conf":
            case "fluo-checkbox-sted":
            case "fluo-checkbox-smlm":
                LFM_step_num = 25;
                load_fluo_img();
                diapragm_pos_fn(-5, -5, 13.0);
                $(".fluo-checkbox").prop("checked", true);
                $(".fluo-checkbox").css("cursor", "not-allowed");
                $("#conf-svg-modal").toggleClass("totally-hidden", true);
                $("#smlm-svg-modal").toggleClass("totally-hidden", true);
                $(".lfm-modal").toggleClass("totally-hidden", true);
                $("#exposure-to").html("3500ms");
                close_all_modals();
                gtag("event", "level_start", {
                    "level_name": "Fluorescence mode begins - LFM simulator"
                  });
                break;
            case "conf-checkbox-up":
            case "conf-checkbox-sted":
            case "conf-checkbox-smlm":
            case "conf-checkbox-01":
                load_conf_img();
                reset_confocal();
                LFM_step_num = 38;
                $(".conf-checkbox").prop("checked", true);
                $(".conf-checkbox").css("cursor", "not-allowed");
                $("#conf-checkbox-01").prop("checked", true);
                $("#conf-checkbox-01").css("cursor", "not-allowed");
                $("#smlm-svg-modal").toggleClass("totally-hidden", true);
                $(".lfm-modal").toggleClass("totally-hidden", true);
                close_all_modals();
                gtag("event", "level_start", {
                    "level_name": "Confocal 01 begins - LFM simulator"
                  });
                break;
            case "conf-checkbox-02":
                if (LFM_step_num != 52) {
                    reset_confocal();
                    jumpto_objective();
                };
                LFM_step_num = 52;
                jumpto_objective();
                $(".conf-checkbox").prop("checked", true);
                $(".conf-checkbox").css("cursor", "not-allowed");
                break;
            case "conf-checkbox-03":
                if (LFM_step_num != 65) {
                    reset_confocal();
                    jumpto_pinhole();
                };
                LFM_step_num = 65;
                jumpto_pinhole();
                $(".conf-checkbox").prop("checked", true);
                $(".conf-checkbox").css("cursor", "not-allowed");
                break;
            case "conf-checkbox-04":
                if (LFM_step_num != 75) {
                    reset_confocal();
                    jumpto_dwell();
                };
                LFM_step_num = 75;
                jumpto_dwell();
                $(".conf-checkbox").prop("checked", true);
                $(".conf-checkbox").css("cursor", "not-allowed");
                break;
            case "conf-checkbox-05":
                if (LFM_step_num != 87) {
                    reset_confocal();
                    jumpto_parrays();
                };
                LFM_step_num = 87;
                jumpto_parrays();
                $(".conf-checkbox").prop("checked", true);
                $(".conf-checkbox").css("cursor", "not-allowed");
                break;
            case "conf-checkbox-06":
                if (LFM_step_num != 92) {
                    reset_confocal();
                    jumpto_multichannel();
                };
                LFM_step_num = 92;
                jumpto_multichannel();
                $(".conf-checkbox").prop("checked", true);
                $(".conf-checkbox").css("cursor", "not-allowed");
                break;
            case "conf-checkbox-07":
                if (LFM_step_num != 107) {
                    reset_confocal();
                    jumpto_zstack();
                };
                LFM_step_num = 107;
                jumpto_zstack();
                $(".conf-checkbox").prop("checked", true);
                $(".conf-checkbox").css("cursor", "not-allowed");
                break;
            case "sted-checkbox-up":
            case "sted-checkbox-conf":
            case "sted-checkbox-smlm":
                load_sted_img();
                reset_sted();
                LFM_step_num = 155;
                $(".sted-checkbox").prop("checked", true);
                $(".sted-checkbox").css("cursor", "not-allowed");
                $("#conf-svg-modal").toggleClass("totally-hidden", true);
                $("#smlm-svg-modal").toggleClass("totally-hidden", true);
                close_all_modals();
                gtag("event", "level_start", {
                    "level_name": "STED mode begins - LFM simulator"
                  });
                break;
            case "smlm-checkbox-up":
            case "smlm-checkbox-conf":
            case "smlm-checkbox-sted":
                load_smlm_img();
                reset_smlm();
                LFM_step_num = 121;
                $(".smlm-checkbox").prop("checked", true);
                $(".smlm-checkbox").css("cursor", "not-allowed");
                $("#conf-svg-modal").toggleClass("totally-hidden", true);
                $(".lfm-modal").toggleClass("totally-hidden", true);
                close_all_modals();
                gtag("event", "level_start", {
                    "level_name": "SMLM mode begins - LFM simulator"
                  });
                break;
            case "dic-checkbox-up":
            case "dic-checkbox-conf":
            case "dic-checkbox-sted":
            case "dic-checkbox-smlm":
                load_dic_img();
                reset_all_bf();
                reset_dic();
                LFM_step_num = 203;
                $(".dic-checkbox").prop("checked", true);
                $(".dic-checkbox").css("cursor", "not-allowed");
                $("#conf-svg-modal").toggleClass("totally-hidden", true);
                $(".lfm-modal").toggleClass("totally-hidden", true);
                close_all_modals();
                gtag("event", "level_start", {
                    "level_name": "DIC mode begins - LFM simulator"
                  });
                break;
            case "phase-checkbox-up":
            case "phase-checkbox-conf":
            case "phase-checkbox-sted":
            case "phase-checkbox-smlm":
                load_phase_img();
                reset_all_bf();
                reset_phase();
                LFM_step_num = 217;
                $(".phase-checkbox").prop("checked", true);
                $(".phase-checkbox").css("cursor", "not-allowed");
                $("#conf-svg-modal").toggleClass("totally-hidden", true);
                $(".lfm-modal").toggleClass("totally-hidden", true);
                close_all_modals();
                gtag("event", "level_start", {
                    "level_name": "Phase mode begins - LFM simulator"
                  });
                break;
            case "polar-checkbox-up":
            case "polar-checkbox-conf":
            case "polar-checkbox-sted":
            case "polar-checkbox-smlm":
                load_polar_img();
                reset_all_bf();
                reset_polar();
                LFM_step_num = 241;
                $(".polar-checkbox").prop("checked", true);
                $(".polar-checkbox").css("cursor", "not-allowed");
                $("#conf-svg-modal").toggleClass("totally-hidden", true);
                $(".lfm-modal").toggleClass("totally-hidden", true);
                close_all_modals();
                gtag("event", "level_start", {
                    "level_name": "Polarised mode begins - LFM simulator"
                  });
                break;
            case "dark-checkbox-up":
            case "dark-checkbox-conf":
            case "dark-checkbox-sted":
            case "dark-checkbox-smlm":
                load_dark_img();
                reset_all_bf();
                reset_dark();
                LFM_step_num = 250;
                $(".dark-checkbox").prop("checked", true);
                $(".dark-checkbox").css("cursor", "not-allowed");
                $("#conf-svg-modal").toggleClass("totally-hidden", true);
                $(".lfm-modal").toggleClass("totally-hidden", true);
                close_all_modals();
                gtag("event", "level_start", {
                    "level_name": "Dark Field mode begins - LFM simulator"
                  });
                break;
        }
        localStorage.removeItem('Conf_end');
    }
    $("#" + thisCheckbox.id).prop("checked", true);
    $("#" + thisCheckbox.id).css('cursor', 'not-allowed');
    if (typeof imgSeqTimeout !== 'undefined') stop_imgSeqAnimation(0);
    if (goNext) next_step();
};
// =======================  END END  ==================== //
// ======================= START FREE MODE COMBINATIONS ======================== //
function freeMode_imgs(slider1Value = stedExc, slider2Value = stedLaser, bool1 = autoscale_bool, bool2 = LUT_bool, bool3 = Laccum_bool) {
    const bools = [bool1, bool2, bool3];
    const mainArr_index = bools.reduce((acc, val, i) => acc + val * Math.pow(2, i), 0);

    const mainArray = [
        [1, 33, 34, 35, 36, 2, 3, 37, 93, 87, 38, 39], // nested array for bool combination 000
        [9, 46, 47, 48, 49, 10, 11, 50, 93, 87, 51, 52], // nested array for bool combination 100
        [17, 59, 60, 61, 62, 18, 19, 63, 94, 89, 64, 65], // nested array for bool combination 010
        [25, 72, 73, 74, 75, 26, 27, 76, 94, 89, 77, 78], // nested array for bool combination 110
        [91, 40, 41, 42, 91, 88, 4, 43, 93, 87, 44, 45], // nested array for bool combination 001
        [91, 53, 54, 55, 91, 88, 12, 56, 93, 87, 57, 58], // nested array for bool combination 101
        [92, 66, 67, 68, 92, 90, 19, 69, 94, 89, 70, 71], // nested array for bool combination 011
        [92, 79, 80, 81, 92, 90, 28, 82, 94, 89, 83, 84], // nested array for bool combination 111
    ];

    const sliderCombination = slider1Value * 4 + slider2Value;
    const value = mainArray[mainArr_index][sliderCombination];

    if (isNaN(value)) {
        deactivate_round_btn("#sted-capture-btn");
        alert("isNaN")
    } else {
        displayed_img = sprites[103][value];
        if (![187, 189, 190, 193, 196, 199, 202].includes(LFM_step_num)) {
            activate_round_btn("#sted-capture-btn", false);
        }
    }

    console.log(`the value is: ${value}`);
    console.log(`the setup is: stedExc=${slider1Value} - stedLaser=${slider2Value}  - autoscale_bool=${bool1} - LUT_bool=${bool2} - Laccum_bool=${bool3}`);
}
// =======================  END END  ==================== //
// ======================= START  ======================== //

const exc_slider_fun = (closest) => {
    if (closest == 2) {
        LFM_step_num !== 203 ? stedExc = 0 : temp_stedExc = 0;
    } else if (closest == 12) {
        LFM_step_num !== 203 ? stedExc = 1 : temp_stedExc = 1;
    } else if (closest == 30) {
        LFM_step_num !== 203 ? stedExc = 2 : temp_stedExc = 2;
    }
    if (LFM_step_num >= 187) freeMode_imgs();
}

// =======================  END END  ==================== //
// ======================= START  ======================== //

const obj_slider_fun = (ui_value, min, max, sprite_parent, sprite, label, label_id) => {
    if (ui_value >= min && ui_value <= max) {
        displayed_img = sprites[sprite_parent][sprite];
        $(`#${label_id} .ui-slider-handle`).text(label);
    } else {
        return
    }
}

// =======================  END END  ==================== //
// =======================  END END  ==================== //
// ======================= START INITIALISE JQUERYUI CONTROLLERS ======================== //
$(function () {
    // ======================= START SLIDERS CHANNEL 1 ======================== //
    $("#bf-focus1").slider({
        range: "min",
        min: 0,
        max: 60,
        value: 0,
        animate: true,
        slide: function (event, ui) {
            if (LFM_step_num < 25) {
                let current_focus = Math.floor(ui.value / 10);
                $imgsrc = $("#bf-microimgs img").eq(current_focus).attr('src');
                $('#bf-mid-img').attr('src', $imgsrc);
                $("#bf-microimgs img").removeClass("bf-visible");
                $("#bf-microimgs img").eq(current_focus).addClass("bf-visible");
            } else if (LFM_step_num > 203) {
                modes_set_img_filters(modes_bright_val, ui.value);
            }
        },
        stop: function (event, ui) {
            if (LFM_step_num < 25) {
                if ((ui.value >= 40 && ui.value <= 45) && (LFM_step_num == 6 || LFM_step_num == 21)) {
                    deactivate_slider("#bf-focus1");
                    next_step();
                } else {
                    $("#bf-instructions-txt").html(instruct_text + "<br><br><br><b>You can do better. Try again.</b>");
                }
            } else if (([209, 214, 221, 232, 245, 254, 267, 276].includes(LFM_step_num)) && (Math.abs(ui.value - dic_true_focus) <= 1)) {
                deactivate_slider("#bf-focus1");
                modes_storaged_bright_val["step_" + (LFM_step_num - 1)] = modes_bright_val;
                next_step();
            }
        },
        disabled: true
    });
    $("#bf-fdiaphragm").slider({
        range: "min",
        min: 0,
        max: 100,
        value: 30,
        animate: true,
        slide: function (event, ui) {
            switch (LFM_step_num) {
                case 7:
                    diaphg_scale = scroll_equation(ui.value, 0, 100, 14.0, 2.0);
                    diaphg_blur = scroll_equation(ui.value, 0, 100, 1.5, 2.5);
                    diaphg_fx.setAttribute("stdDeviation", diaphg_blur);
                    diapragm_pos_fn(diaphg_x, diaphg_y, diaphg_scale);
                    break;
                case 10:
                    diaphg_scale = scroll_equation(ui.value, 0, 100, 14.0, 2.0);
                    diaphg_x = scroll_equation(ui.value, 0, 100, -5, uncentered_diaphg_x);
                    diaphg_y = scroll_equation(ui.value, 0, 100, -5, uncentered_diaphg_y);
                    diapragm_pos_fn(diaphg_x, diaphg_y, diaphg_scale);
                    break;
            }
        },
        stop: function (event, ui) {
            if (LFM_step_num == 7 && ui.value == 100) {
                deactivate_slider("#bf-fdiaphragm");
                next_step();
            } else if (LFM_step_num == 10 && diaphg_scale > 12.8) {
                deactivate_slider("#bf-fdiaphragm");
                next_step();
            }
        },
        disabled: true
    });
    $("#bf-moveslide").slider({
        range: "min",
        min: 0,
        max: 100,
        value: 100,
        animate: true,
        create: function (event, ui) {
            let d = $('#bf-moveslide-ranges');
            d.appendTo(d.parent());
        },
        slide: function (event, ui) {
            if (LFM_step_num < 25) {
                let move_slide_X = scroll_equation(ui.value, 0, 100, _w * -1, 0);
                $("#bf-wh-balance").css({
                    transform: 'translateX(' + move_slide_X + 'px)'
                });
            } else if (LFM_step_num == 210 || LFM_step_num == 211) {
                let dic_count;
                (ui.value !== 100) ? dic_count = Math.floor(ui.value / 5) + 2: dic_count = 21;
                current_dic = sprites[104][dic_count];
                modes_set_img_filters();
            } else if (LFM_step_num >= 215 && LFM_step_num < 219) {
                let dic2_count;
                dic2_count = Math.floor((ui.value + 2) / 7) + 24;
                current_dic = sprites[104][dic2_count];
                modes_set_img_filters();
            } else if ([247, 248, 249, 250].includes(LFM_step_num)) {
                let polar_count;
                polar_rock_bool ? polar_count = Math.floor(ui.value / 5.5) + 1 : polar_count = ui.value;
                let polar_arr;
                polar_rock_bool ? polar_arr = 109 : polar_arr = 108;
                current_dic = sprites[polar_arr][polar_count];
                modes_set_img_filters();
            }
        },
        start: function (event, ui) {
            if (LFM_step_num < 25) _w = $("#bf-microimgs").width();
        },
        stop: function (event, ui) {
            if ((ui.value <= 4 && LFM_step_num == 14) || (ui.value >= 99 && LFM_step_num == 17)) {
                deactivate_slider("#bf-moveslide");
                next_step();
            } else if ([210, 215, 247].includes(LFM_step_num)) {
                $(this).toggleClass("current-slider", false);
                dic_rotation1[0] = ui.value;
                dic_rotation1[1] = current_dic;
                modes_storaged_bright_val["step_" + (LFM_step_num - 1)] = modes_bright_val;
                next_step();
            } else if (LFM_step_num == 211) {
                dic_rotation1[0] = ui.value;
                dic_rotation1[1] = current_dic;
            }
        },
        disabled: true
    });
    $("#bf-lintensity").slider({
        range: "min",
        min: 0,
        max: 100,
        value: 0,
        animate: true,
        slide: function (event, ui) {
            // if ([262, 263, 265, 266, 267, 268, 269, 275, 276].includes(LFM_step_num)) ui.value *= 1.5;
            let ui_val = ui.value
            if (LFM_step_num > 261) ui_val *= 1.5;
            modes_set_img_filters(ui_val);
        },
        stop: function (event, ui) {
            // if (([208, 213, 220, 229, 231, 253].includes(LFM_step_num)) && (Math.abs(ui.value - dic_true_bright) <= 20)) {
            //     $(this).toggleClass("current-slider", false);
            //     modes_storaged_bright_val["step_" + (LFM_step_num - 1)] = modes_bright_val;
            //     next_step();
            // }
            // if ([244, 262, 266, 275].includes(LFM_step_num) && ui.value >= 5 && ui.value <= 95) {
            //     $(this).toggleClass("current-slider", false);
            //     modes_storaged_bright_val["step_" + (LFM_step_num - 1)] = modes_bright_val;
            //     next_step();
            // }
            if (LFM_step_num > 207) {
                $(this).toggleClass("current-slider", false);
                modes_storaged_bright_val["step_" + (LFM_step_num - 1)] = ui.value;
                // console.log(`modes_storaged_bright_val.step_${LFM_step_num - 1} = ${modes_storaged_bright_val["step_" + (LFM_step_num - 1)]}`);
            }
            if ([208, 213, 220, 229, 231, 244, 253, 262, 266, 275].includes(LFM_step_num) && ui.value >= 5 && ui.value <= 95) {
                next_step();
            }
        },
        disabled: true
    });
    $("#bf-cfocus").slider({
        range: "min",
        min: 0,
        max: 100,
        value: 0,
        animate: true,
        slide: function (event, ui) {
            if (LFM_step_num == 8) {
                if (ui.value <= 82) {
                    diaphg_blur = scroll_equation(ui.value, 0, 82, 2.5, 1.0);
                } else if (ui.value >= 87) {
                    diaphg_blur = scroll_equation(ui.value, 87, 100, 0.9, 2.0);
                } else {
                    diaphg_blur = 0;
                }
                diaphg_fx.setAttribute("stdDeviation", diaphg_blur);
            }
            if ([225, 236, 258, 271].includes(LFM_step_num)) {
                phase_rings(undefined, undefined, ui.value);
            }
        },
        stop: function (event, ui) {
            if (LFM_step_num == 8) {
                if (ui.value > 82 && ui.value < 86) {
                    deactivate_slider("#bf-cfocus");
                    next_step();
                }
            }
            if ([225, 236, 258, 271].includes(LFM_step_num)) {
                phase_rings(undefined, undefined, ui.value);
                if (Math.abs(phase_ring_in_focus - ui.value) <= 4) next_step();
            }
        },
        disabled: true
    });
    $("#bf-caperture").slider({
        range: "min",
        min: 0,
        max: 100,
        value: 77,
        animate: true,
        slide: function (event, ui) {
            diaphg_scale = scroll_equation(ui.value, 0, 100, 14.0, 2.0);
            diapragm_pos_fn(diaphg_x, diaphg_y, diaphg_scale);
        },
        stop: function (event, ui) {
            if (diaphg_scale < 10 && diaphg_scale > 9.4) { //optimal is 2.10
                deactivate_slider("#bf-caperture");
                next_step();
            }
        },
        disabled: true
    });
    $("#bf-cond-lintensity").slider({
        range: "min",
        min: 0,
        max: 100,
        value: 0,
        animate: true,
        slide: function (event, ui) {},
        stop: function (event, ui) {},
        disabled: true
    });
    $("#exposure").slider({
        range: "min",
        min: 0,
        max: 7,
        value: 2,
        animate: true,
        slide: function (event, ui) {
            switch (LFM_step_num) {
                case 18:
                case 19:
                case 20:
                    bf_exposure_10x_fun(ui.value);
                    break;
                case 23:
                case 24:
                case 25:
                    bf_exposure_40x_fun(ui.value);
                    break;
                case 217:
                case 241:
                    popup_exposure_bright_val = ui.value - dic_max_exposure;
                    modes_set_img_filters();
                    break;
                case 249:
                case 250:
                case 264:
                case 278:
                    if (ui.value <= dic_max_exposure) {
                        popup_exposure_bright_val = scroll_equation(ui.value, 0, dic_max_exposure, -220, 0);
                    } else if (ui.value > dic_max_exposure) {
                        popup_exposure_bright_val = scroll_equation(ui.value, dic_max_exposure, dic_max_exposure * 2, 0, 270);
                    }
                    modes_set_img_filters();
                    break;
                default:
                    break;
            }
            if (LFM_step_num < 38) {
                $imgsrc = $("#bf-microimgs img").eq(ui.value).attr('src');
                $('#bf-mid-img').attr('src', $imgsrc);
                $("#bf-microimgs img").removeClass("bf-visible");
                $("#bf-microimgs img").eq(ui.value).addClass("bf-visible");
                if (LFM_step_num > 26) {
                    $imgsrc_lut = $("#lut-imgs img").eq(ui.value).attr('src');
                    $('#lut-bck-img').attr('src', $imgsrc_lut);
                    $("#lut-imgs img").removeClass("bf-visible");
                    $("#lut-imgs img").eq(ui.value).addClass("bf-visible");
                }
            }
        },
        start: function (event, ui) {
            if ([18, 23, 29, 34].includes(LFM_step_num)) {
                activate_sqr_btn("#lut-btn");
                next_step();
            } else if ([19, 24, 30, 36].includes(LFM_step_num) && LUT_bool) {
                activate_sqr_btn("#bf-capture-btn");
            }
        },
        stop: function (event, ui) {
            $("#exposure").toggleClass("current-slider", false);
        },
        disabled: true
    });
    // ======================= START SLIDERS CHANNEL 2 ======================== //
    $("#laser2").slider({
        orientation: "vertical",
        range: "max",
        min: 0,
        max: 100,
        step: 5,
        value: 0,
        animate: true,
        create: function (event, ui) {},
        slide: function (event, ui) {
            let handle = $("#laser2 .ui-slider-handle");
            handle.text(`${ui.value}%`);
        },
        stop: function (event, ui) {},
        disabled: true
    });
    $("#gain2").slider({
        orientation: "vertical",
        range: "max",
        min: 0,
        max: 69,
        step: 5,
        value: 0,
        animate: true,
        create: function (event, ui) {},
        slide: function (event, ui) {
            let handle = $("#gain2 .ui-slider-handle");
            handle.text(`${ui.value}%`);
        },
        stop: function (event, ui) {},
        disabled: true
    });
    $("#offset2").slider({
        orientation: "vertical",
        range: "max",
        min: -40,
        max: 40,
        value: 0,
        animate: true,
        create: function (event, ui) {},
        slide: function (event, ui) {
            let handle = $("#offset2 .ui-slider-handle");
            handle.text(ui.value);
        },
        stop: function (event, ui) {},
        disabled: true
    });
    // =======================  END SLIDERS CHANNEL 2 END  ==================== //
    // ======================= START SLIDERS CHANNEL 3 ======================== //
    $("#laser3").slider({
        orientation: "vertical",
        range: "max",
        min: 0,
        max: 100,
        step: 1,
        value: 0,
        animate: true,
        slide: function (event, ui) {
            if (ui.value > 80 && ui.value <= 100) {
                return false;
            }
            let handle = $("#laser3 .ui-slider-handle");
            if (LFM_step_num == 42 || LFM_step_num == 48) {
                switch (ui.value) {
                    case 2:
                    case 5:
                    case 7:
                    case 10:
                    case 20:
                    case 40:
                    case 60:
                    case 80:
                        handle.text(`${ui.value}%`);
                        break;
                    default:
                        handle.text("");
                }
            }
            if (LFM_step_num == 48) {
                switch (ui.value) {
                    case 0:
                        displayed_img = sprites[28][0];
                        break;
                    case 2:
                        displayed_img = sprites[28][1];
                        break;
                    case 5:
                        displayed_img = sprites[28][2];
                        break;
                    case 7:
                        displayed_img = sprites[28][3];
                        break;
                    case 10:
                        displayed_img = sprites[28][4];
                        break;
                    case 20:
                        displayed_img = sprites[28][5];
                        break;
                    case 40:
                        displayed_img = sprites[28][6];
                        break;
                    case 60:
                        displayed_img = sprites[28][7];
                        break;
                    case 80:
                        displayed_img = sprites[28][8];
                        break;
                }
            }
            if (LFM_step_num == 61) {
                obj_slider_fun(ui.value, 0, 0, 32, 0, "", "laser3");
                obj_slider_fun(ui.value, 1, 4, 32, 1, "1%", "laser3");
                obj_slider_fun(ui.value, 5, 9, 32, 2, "5%", "laser3");
                obj_slider_fun(ui.value, 10, 14, 32, 3, "10%", "laser3");
                obj_slider_fun(ui.value, 15, 19, 32, 4, "15%", "laser3");
                obj_slider_fun(ui.value, 20, 29, 32, 5, "20%", "laser3");
                obj_slider_fun(ui.value, 30, 39, 32, 6, "30%", "laser3");
                obj_slider_fun(ui.value, 40, 49, 32, 7, "40%", "laser3");
                obj_slider_fun(ui.value, 50, 59, 32, 8, "50%", "laser3");
                obj_slider_fun(ui.value, 60, 69, 32, 9, "60%", "laser3");
                obj_slider_fun(ui.value, 70, 79, 32, 10, "70%", "laser3");
                obj_slider_fun(ui.value, 80, 100, 32, 11, "80%", "laser3");
            }
        },
        stop: function (event, ui) {
            if (LFM_step_num == 42 || LFM_step_num == 48) {
                if (ui.value == 5) next_step();
            }
            if (LFM_step_num == 61 && (ui.value >= 20 && ui.value <= 29)) next_step();

        }
    });

    $("#laser3").slider("pips", {
        rest: "label",
        suffix: "%",
        step: 20
    });
    $("#laser3").slider("disable");


    $("#gain3").slider({
        orientation: "vertical",
        range: "max",
        min: 0,
        max: 69,
        step: 1,
        value: 0,
        animate: true,
        slide: function (event, ui) {
            let handle = $("#gain3 .ui-slider-handle");
            let sprite_vis_gain = Math.floor(ui.value / 10);
            let val_vis_gain = (sprite_vis_gain * 10) + 20;
            if (LFM_step_num == 41) handle.text(`${val_vis_gain}V`);
            if (LFM_step_num == 47) {
                displayed_img = sprites[27][sprite_vis_gain];
                handle.text(`${val_vis_gain}V`);
            }
            if (LFM_step_num == 60) {
                obj_slider_fun(ui.value, 0, 10, 31, 0, "20V", "gain3");
                obj_slider_fun(ui.value, 11, 20, 31, 1, "30V", "gain3");
                obj_slider_fun(ui.value, 21, 28, 31, 2, "40V", "gain3");
                obj_slider_fun(ui.value, 29, 35, 31, 3, "48V", "gain3");
                obj_slider_fun(ui.value, 36, 40, 31, 4, "55V", "gain3");
                obj_slider_fun(ui.value, 41, 48, 31, 5, "60V", "gain3");
                obj_slider_fun(ui.value, 49, 54, 31, 6, "68V", "gain3");
                obj_slider_fun(ui.value, 55, 60, 31, 7, "74V", "gain3");
                obj_slider_fun(ui.value, 61, 69, 31, 8, "80V", "gain3");
            }
        },
        stop: function (event, ui) {
            let val_vis_gain = (Math.floor(ui.value / 10) * 10) + 20;
            if (LFM_step_num == 41 && val_vis_gain == 40) next_step();
            if (LFM_step_num == 47 && val_vis_gain == 50) next_step();
            if (LFM_step_num == 60 && (ui.value >= 41 && ui.value <= 48)) next_step();
        },
        disabled: true
    });
    $("#offset3").slider({
        orientation: "vertical",
        range: "max",
        min: -60,
        max: 60,
        value: 0,
        animate: true,
        slide: function (event, ui) {
            let handle = $("#offset3 .ui-slider-handle");
            if (LFM_step_num == 49) {
                if ((ui.value > 40 && ui.value <= 60) || (ui.value < -40 && ui.value >= -60)) {
                    return false;
                }
                switch (ui.value) {
                    case 40:
                        handle.text(ui.value);
                        displayed_img = sprites[29][0];
                        break;
                    case 10:
                        handle.text(ui.value);
                        displayed_img = sprites[29][1];
                        break;
                    case 5:
                        handle.text(ui.value);
                        displayed_img = sprites[29][2];
                        break;
                    case 0:
                        handle.text(ui.value);
                        displayed_img = sprites[29][3];
                        break;
                    case -5:
                        handle.text(ui.value);
                        displayed_img = sprites[29][4];
                        break;
                    case -10:
                        handle.text(ui.value);
                        displayed_img = sprites[29][5];
                        break;
                    case -40:
                        handle.text(ui.value);
                        displayed_img = sprites[29][6];
                        break;
                    default:
                        handle.text("");
                }
            }

            if (LFM_step_num == 62) {
                obj_slider_fun(ui.value, -65, -56, 33, 12, "-60", "offset3");
                obj_slider_fun(ui.value, -55, -46, 33, 11, "-50", "offset3");
                obj_slider_fun(ui.value, -45, -36, 33, 10, "-40", "offset3");
                obj_slider_fun(ui.value, -35, -26, 33, 9, "-30", "offset3");
                obj_slider_fun(ui.value, -25, -16, 33, 8, "-20", "offset3");
                obj_slider_fun(ui.value, -15, -6, 33, 7, "-10", "offset3");
                obj_slider_fun(ui.value, -5, 5, 33, 6, "0", "offset3");
                obj_slider_fun(ui.value, 6, 15, 33, 5, "10", "offset3");
                obj_slider_fun(ui.value, 16, 25, 33, 4, "20", "offset3");
                obj_slider_fun(ui.value, 26, 35, 33, 3, "30", "offset3");
                obj_slider_fun(ui.value, 36, 45, 33, 2, "40", "offset3");
                obj_slider_fun(ui.value, 46, 55, 33, 1, "50", "offset3");
                obj_slider_fun(ui.value, 56, 65, 33, 0, "60", "offset3");
            }
        },
        stop: function (event, ui) {
            if ((LFM_step_num == 49) && (ui.value > (-5) && ui.value < 5)) next_step();
            if ((LFM_step_num == 62) && (ui.value >= 6 && ui.value <= 15)) next_step();
        },
        disabled: true
    });
    // =======================  END SLIDERS CHANNEL 3 END  ==================== //
    // ======================= START SLIDERS CHANNEL 4 ======================== //
    $("#laser4").slider({
        orientation: "vertical",
        range: "max",
        min: 0,
        max: 100,
        step: 5,
        value: 0,
        animate: true,
        slide: function (event, ui) {
            let handle = $("#laser1 .ui-slider-handle");
            handle.text(`${ui.value}%`);
        },
        stop: function (event, ui) {},
        disabled: true
    });
    $("#gain4").slider({
        orientation: "vertical",
        range: "max",
        min: 0,
        max: 69,
        step: 5,
        value: 0,
        animate: true,
        slide: function (event, ui) {
            let handle = $("#gain1 .ui-slider-handle");
            handle.text(`${ui.value}%`);
        },
        stop: function (event, ui) {},
        disabled: true
    });
    $("#offset4").slider({
        orientation: "vertical",
        range: "max",
        min: -40,
        max: 40,
        value: 0,
        animate: true,
        slide: function (event, ui) {
            let handle = $("#offset1 .ui-slider-handle");
            handle.text(ui.value);
        },
        stop: function (event, ui) {},
        disabled: true
    });
    // =======================  END SLIDERS CHANNEL 4 END  ==================== //

    // ======================= START OTHER SLIDERS ======================== //
    $("#zpos").slider({
        orientation: "vertical",
        range: "max",
        min: 0,
        max: 99,
        value: 50,
        step: 1,
        animate: true,
        slide: function (event, ui) {
            let max_zpos = $("#zpos").slider("option", "max");
            let spt = scroll_equation(ui.value, 0, max_zpos, max_zpos, 0);
            if (LFM_step_num == 58) {
                let sprite_zpos = Math.floor(spt / 5);
                displayed_img = sprites[30][sprite_zpos];
            }
            if (LFM_step_num == 110) {
                displayed_img = sprites[38][spt];
                if (spt < 1 || spt > 7) {
                    deactivate_sqr_btn("#topz-btn");
                    $("#topz-label").toggleClass("label-disabled", true);
                } else {
                    activate_sqr_btn("#topz-btn");
                    $("#topz-label").toggleClass("label-disabled", false);
                }
            }
            if (LFM_step_num == 109) {
                displayed_img = sprites[38][spt];
                if (spt < 130 || spt > 185) {
                    deactivate_sqr_btn("#bottomz-btn");
                    $("#bottomz-label").toggleClass("label-disabled", true);
                } else {
                    activate_sqr_btn("#bottomz-btn");
                    $("#bottomz-label").toggleClass("label-disabled", false);
                }
            }
            $("#range .stats-value .stat-title").text("126µm");
            $("#range .stats-value .stat-title").css('opacity', '0');
        },
        stop: function (event, ui) {
            $("#zpos").toggleClass("current-slider", false);
            let max_zpos = $("#zpos").slider("option", "max");
            let spt = scroll_equation(ui.value, 0, max_zpos, max_zpos, 0);
            let sprite_zpos = Math.floor(spt / 5);
            if (LFM_step_num == 58 && sprite_zpos == 8) next_step();
            if (LFM_step_num == 109 && (spt >= 130 && spt <= 185)) {
                activate_sqr_btn("#bottomz-btn");
                $("#bottomz-label").toggleClass("label-disabled", false);
            }
            if (LFM_step_num == 110 && (spt >= 1 && spt <= 7)) {
                activate_sqr_btn("#topz-btn");
                $("#topz-label").toggleClass("label-disabled", false);
            }
        },
        disabled: true
    });
    $("#videozstacks").slider({
        range: "min",
        min: 0,
        max: 1,
        value: 0,
        step: 0.1,
        animate: true,
        slide: function (event, ui) {
            //            if (LFM_step_num == 58) {
            z_vid.currentTime = ui.value;
            //            }
        },
        stop: function (event, ui) {
            $("#videozstacks").toggleClass("current-slider", false);
            z_vid.currentTime = ui.value;
        }
    });
    $("#zoom").slider({
        range: "min",
        min: 0,
        max: 4,
        value: 0,
        step: 1,
        animate: true,
        slide: function (event, ui) {
            if (LFM_step_num == 92) {
                if (parrays_bool) {
                    if (rasterZoomEffect != undefined) {
                        cancelAnimationFrame(rasterZoomEffect);
                        tvCounter = 2;
                        raster_zoom();
                    }
                } else {
                    if ($("#capture-btn").prop('disabled')) {
                        deactivate_round_btn("#live-btn");
                        activate_round_btn("#live-btn");
                    } else {
                        deactivate_round_btn("#capture-btn");
                    }
                }
            }
        },
        stop: function (event, ui) {
            $("#zoom").toggleClass("current-slider", false);
            if (LFM_step_num == 92) {
                $("a").toggleClass("current-control", false);
                $("#image-size-button").toggleClass("current-control", false);
            }
        },
        disabled: true
    });
    // =======================  END OTHER SLIDERS END  ==================== //

    // ======================= START SLIDERS SMLM ======================== //
    $("#smlm-laser").slider({
        orientation: "vertical",
        range: "max",
        min: 0,
        max: 100,
        step: 1,
        value: 0,
        animate: true,
        create: function (event, ui) {},
        slide: function (event, ui) {
            let handle = $("#smlm-laser .ui-slider-handle");
            handle.text(`${ui.value}%`);
            if (LFM_step_num < 126 && ui.value >= 1) {
                handle.text("1%");
                return false;
            }
            if (LFM_step_num == 134) {
                switch (true) {
                    case ui.value <= 1:
                        change_animation(78);
                        break;
                    case ui.value >= 2 && ui.value <= 7:
                        change_animation(79);
                        break;
                    case ui.value >= 8 && ui.value <= 13:
                        change_animation(80);
                        break;
                    case ui.value >= 14 && ui.value <= 20:
                        change_animation(81);
                        break;
                    case ui.value >= 21 && ui.value <= 26:
                        change_animation(82);
                        break;
                    case ui.value >= 27 && ui.value <= 32:
                        change_animation(83);
                        break;
                    case ui.value >= 33 && ui.value <= 38:
                        change_animation(84);
                        break;
                    case ui.value >= 39 && ui.value <= 44:
                        change_animation(85);
                        break;
                    case ui.value >= 45 && ui.value <= 51:
                        change_animation(86);
                        break;
                    case ui.value >= 52 && ui.value <= 57:
                        change_animation(87);
                        break;
                    case ui.value >= 58 && ui.value <= 63:
                        change_animation(88);
                        break;
                    case ui.value >= 64 && ui.value <= 69:
                        change_animation(89);
                        break;
                    case ui.value >= 70 && ui.value <= 75:
                        change_animation(90, 10);
                        break;
                    case ui.value >= 76 && ui.value <= 81:
                        change_animation(91, 10);
                        break;
                    case ui.value >= 82 && ui.value <= 88:
                        change_animation(92, 10);
                        break;
                    case ui.value >= 89 && ui.value <= 94:
                        change_animation(93, 10);
                        break;
                    case ui.value >= 95 && ui.value <= 100:
                        change_animation(94, 10);
                        break;
                }
            }
        },
        stop: function (event, ui) {
            if (LFM_step_num == 124 && ui.value <= 1) next_step();
            if (LFM_step_num == 134 && ui.value >= 82 && ui.value <= 87) next_step();
        },
        disabled: true
    });

    $("#smlm-focus").slider({
        orientation: "vertical",
        range: "max",
        min: 0,
        max: 109,
        step: 1,
        value: 0,
        animate: true,
        slide: function (event, ui) {
            let handle = $("#smlm-focus .ui-slider-handle");
            let current_val = Math.round(scroll_equation(ui.value, 0, 150, 0, 1000));
            let current_sp = parseInt(ui.value / 10);
            handle.text(`${current_val}µm`);
            change_animation(45 + current_sp);
        },
        stop: function (event, ui) {
            if (LFM_step_num == 126) {
                if (ui.value >= 50 && ui.value <= 59) next_step();
            }
        },
        disabled: true
    });
    $("#int-threshold").slider({
        range: "min",
        min: 0,
        max: 109,
        value: 109,
        step: 1,
        animate: true,
        slide: function (event, ui) {
            let current_val = parseInt(ui.value / 10) + 1;
            let current_sp = scroll_equation(current_val, 1, 11, 11, 1);
            if (LFM_step_num == 140) draw_single(smlm_ctx_r, sprites[96][current_sp]);
            if (LFM_step_num == 150) draw_single(smlm_ctx_r, sprites[99][current_sp]);
        },
        stop: function (event, ui) {
            if (ui.value >= 50 && ui.value <= 59) next_step();
        },
        disabled: true
    });
    // =======================  END SLIDERS SMLM END  ==================== //

    // ======================= START SLIDERS SMLM ======================== //
    $("#sted-channel-1-laser").slider({
        orientation: "vertical",
        range: "max",
        min: 0,
        max: 100,
        step: 1,
        value: 0,
        animate: true,
        slide: function (event, ui) {
            switch (LFM_step_num) {
                case 160:
                    if (ui.value > 2 && ui.value <= 100) {
                        return false;
                    }
                    break;
                case 167:
                    if (ui.value > 12 && ui.value <= 100) {
                        return false;
                    }
                    break;
                case 187:
                    if (ui.value > 12 && ui.value <= 100) {
                        return false;
                    }
                    break;
                case 194:
                    if (ui.value > 30 && ui.value <= 100) {
                        return false;
                    }
                    break;
                case 191:
                    if (ui.value > 12 && ui.value <= 100) {
                        return false;
                    }
                    break;
                case 199:
                    if ((ui.value < 12 && ui.value >= 0) || (ui.value > 30 && ui.value <= 100)) {
                        return false;
                    }
                    break;
            }
        },
        stop: function (event, ui) {
            let value = ui.value;
            let allowedValues = [2, 12, 30];
            let closestValue;
            if (!allowedValues.includes(value)) {
                if (LFM_step_num == 191 && (ui.value > 12 && ui.value <= 0)) return false;
                closestValue = allowedValues.reduce((prev, curr) => (Math.abs(curr - value) < Math.abs(prev - value) ? curr : prev));
                $(this).slider("value", closestValue);
            } else {
                closestValue = value;
            }
            switch (LFM_step_num) {
                case 160:
                    if (closestValue == 2) next_step();
                    break;
                case 167:
                    if (closestValue == 12) {
                        next_step();
                    }
                    break;
                case 187:
                    exc_slider_fun(closestValue);
                    if (closestValue == 2) next_step();
                    break;
                case 191:
                case 199:
                    if (closestValue == 12) {
                        exc_slider_fun(closestValue);
                        next_step();
                    }
                    break;
                case 194:
                    if (closestValue == 30) {
                        exc_slider_fun(closestValue);
                        next_step();
                    }
                    break;
                case 203:
                    exc_slider_fun(closestValue);
                    break;
                default:
                    break;
            }
        }
    });

    $("#sted-channel-1-laser").slider("pips", {
        rest: "label",
        suffix: "%",
        step: 2
    });

    $("#sted-channel-1-laser .ui-slider-pip").toggleClass("totally-hidden", true);
    $("#sted-channel-1-laser .ui-slider-pip-2").toggleClass("totally-hidden", false);
    $("#sted-channel-1-laser .ui-slider-pip-12").toggleClass("totally-hidden", false);
    $("#sted-channel-1-laser .ui-slider-pip-12 .ui-slider-label").html("6%");
    $("#sted-channel-1-laser .ui-slider-pip-30").toggleClass("totally-hidden", false);
    $("#sted-channel-1-laser .ui-slider-pip-30 .ui-slider-label").html("18%");
    $("#sted-channel-1-laser .ui-slider-pip-100").toggleClass("totally-hidden", false);
    $("#sted-channel-1-laser").slider("disable");

    $("#sted-laser").slider({
        orientation: "vertical",
        range: "max",
        min: 0,
        max: 100,
        step: 1,
        value: 0,
        animate: true,
        slide: function (event, ui) {
            switch (LFM_step_num) {
                case 168:
                    if (ui.value > 10 && ui.value <= 100) {
                        return false;
                    }
                    break;
                case 172:
                    if (ui.value > 35 && ui.value <= 100) {
                        return false;
                    }
                    break;
            }
        },
        stop: function (event, ui) {
            let value = ui.value;
            let allowedValues = [0, 10, 35, 100];
            let closestValue;
            if (!allowedValues.includes(value)) {
                closestValue = allowedValues.reduce((prev, curr) => (Math.abs(curr - value) < Math.abs(prev - value) ? curr : prev));
                $(this).slider("value", closestValue);
            } else {
                closestValue = value;
            }
            switch (LFM_step_num) {
                case 168:
                    if (closestValue == 10) next_step();
                    break;
                case 172:
                    if (closestValue == 35) next_step();
                    break;
                default:
                    if (LFM_step_num >= 187) {
                        if (closestValue == 0) {
                            LFM_step_num !== 203 ? stedLaser = 0 : temp_stedLaser = 0;
                        } else if (closestValue == 10) {
                            LFM_step_num !== 203 ? stedLaser = 1 : temp_stedLaser = 1;
                        } else if (closestValue == 35) {
                            LFM_step_num !== 203 ? stedLaser = 2 : temp_stedLaser = 2;
                        } else if (closestValue == 100) {
                            LFM_step_num !== 203 ? stedLaser = 3 : temp_stedLaser = 3;
                            if (LFM_step_num == 200) next_step();
                        }
                        freeMode_imgs();
                    }
                    break;
            }

        }
    });

    $("#sted-laser").slider("pips", {
        rest: "label",
        suffix: "%",
        step: 5
    });

    $("#sted-laser .ui-slider-pip").toggleClass("totally-hidden", true);
    $("#sted-laser .ui-slider-pip-0").toggleClass("totally-hidden", false);
    $("#sted-laser .ui-slider-pip-10").toggleClass("totally-hidden", false);
    $("#sted-laser .ui-slider-pip-35").toggleClass("totally-hidden", false);
    $("#sted-laser .ui-slider-pip-100").toggleClass("totally-hidden", false);
    $("#sted-laser").slider("disable");

    // =======================  END SLIDERS SMLM END  ==================== //
    // ======================= START SELECTMENUS ======================== //
    $("#step-size").selectmenu({
        select: function (event, data) {
            switch (data.item.value) {
                case "1":
                    if (LFM_step_num == 111) step_size_optimal_fn();
                    break;
                case "7":
                    if (LFM_step_num == 115) step_size_5_fn();
                    break;
            }
        },
        disabled: true
    });

    $("#slices").selectmenu({
        select: function (event, data) {
            switch (data.item.value) {
                case "a":
                    break;
                case "b":
                    break;
            }
        },
        disabled: true
    });

    $("#look-up").selectmenu({
        select: function (event, data) {
            switch (data.item.value) {
                case "2":
                    LUT_underover_fn();
                    break;
                case "3":
                    LUT_default_fn();
                    break;
            }
        },
        disabled: true
    });

    $("#objective").selectmenu({
        select: function (event, data) {
            switch (data.item.value) {
                case "4":
                    objective_40x075_fn();
                    break;
            }
        },
        disabled: true
    });

    $("#scan-mode").selectmenu({
        select: function (event, data) {
            switch (data.item.value) {
                case "1":
                    scan_mode_sim_fn();
                    break;
                case "2":
                    scan_mode_seq_fn();
                    break;
            }
        },
        disabled: true
    });

    $("#image-size").selectmenu({
        select: function (event, data) {
            switch (data.item.value) {
                case "1":
                    image_2048_fn();
                    break;
                case "2":
                    image_1024_fn();
                    break;
                case "3":
                    image_512_fn();
                    break;
                case "4":
                    image_256_fn();
                    break;
                case "5":
                    image_128_fn();
                    break;
            }
        },
        disabled: true
    });

    $("#pixel-dwell").selectmenu({
        select: function (event, data) {
            switch (data.item.value) {
                case "1":
                    pixel_dwell_2sec_fn();
                    break;
                case "2":
                    pixel_dwell_4sec_fn();
                    break;
                case "4":
                    pixel_dwell_12sec_fn();
                    break;
            }
            $("#fps-txt").html((fRate / 12).toFixed(3));
        },
        disabled: true
    });

    $("#pinhole-size").selectmenu({
        select: function (event, data) {
            switch (data.item.value) {
                case "1":
                    pinhole_closed_fn();
                    break;
                case "4":
                    pinhole_1AU_fn();
                    break;
                case "8":
                    pinhole_open_fn();
                    break;
            }
        },
        disabled: true
    });

    $("#sted-l-accumulation").selectmenu({
        select: function (event, data) {
            switch (data.item.value) {
                case "2":
                    LFM_step_num !== 203 ? Laccum_bool = 0 : temp_Laccum_bool = 0;
                    if (LFM_step_num == 169 || LFM_step_num == 188) next_step();
                    break;
                case "3":
                    LFM_step_num !== 203 ? Laccum_bool = 1 : temp_Laccum_bool = 1;
                    if (LFM_step_num == 177) next_step();
                    break;
            }
        },
        disabled: true
    });

    $("#sted-look-up").selectmenu({
        select: function (event, data) {
            switch (data.item.value) {
                case "1":
                    LUT_bool = 0;
                    break;
                case "2":
                    LUT_bool = 1;
                    if (LFM_step_num == 182) {
                        draw_single(sted_ctx_l, sprites[103][24]);
                        next_step();
                    }
                    break;
            }
            if (LFM_step_num == 203) {
                freeMode_imgs();
                draw_single(sted_ctx_l, displayed_img);
            }
        },
        disabled: true
    });

    $("#sted-objective").selectmenu({
        select: function (event, data) {
            switch (data.item.value) {
                case "7":
                    next_step();
                    break;
            }
        },
        disabled: true
    });

    $("#sted-scan-mode").selectmenu({
        select: function (event, data) {
            switch (data.item.value) {
                case "1":
                    scan_mode_sim_fn();
                    break;
                case "2":
                    scan_mode_seq_fn();
                    break;
            }
        },
        disabled: true
    });

    $("#sted-image-size").selectmenu({
        select: function (event, data) {
            switch (data.item.value) {
                case "2":
                    next_step();
                    break;
            }
        },
        disabled: true
    });

    $("#sted-pixel-dwell").selectmenu({
        select: function (event, data) {
            switch (data.item.value) {
                case "2":
                    next_step();
                    break;
            }
        },
        disabled: true
    });

    $("#sted-pinhole-size").selectmenu({
        select: function (event, data) {
            switch (data.item.value) {
                case "1":
                    pinhole_closed_fn();
                    break;
                case "4":
                    pinhole_1AU_fn();
                    break;
                case "8":
                    pinhole_open_fn();
                    break;
            }
        },
        disabled: true
    });

    $("#sted-zoom").slider({
        range: "min",
        min: 0,
        max: 1,
        value: 0,
        step: 1,
        animate: true,
        slide: function (event, ui) {
            switch (ui.value) {
                case 0:
                    $("#pixel-size-txt").html("120 nm");
                    break;
                case 1:
                    $("#pixel-size-txt").html("20 nm");
                    break;
            }
        },
        stop: function (event, ui) {
            $("#sted-zoom").toggleClass("current-slider", false);
            if (ui.value == 1) {
                if (rasterEffect != undefined) cancelAnimationFrame(rasterEffect);
                tvCounter = 2;
                displayed_img = sprites[103][1];
                raster_it(false, true, sted_ctx_l);
                next_step();
            }
        },
        disabled: true
    });
    $("#smlm-objective").selectmenu({
        select: function (event, data) {
            switch (data.item.value) {
                case "7":
                    next_step();
                    break;
            }
        },
        disabled: true
    });

    $("#smlm-exposure").selectmenu({
        select: function (event, data) {
            if (LFM_step_num == 125 && data.item.value == "7") {
                next_step();
            } else if (LFM_step_num == 127) {
                switch (data.item.value) {
                    case "9":
                        change_animation(parseInt(data.item.value) + 55, 5, 3);
                        smlm_exposure_bol = false;
                        break;
                    case "8":
                        change_animation(parseInt(data.item.value) + 55, 5, 6);
                        smlm_exposure_bol = true;
                        break;
                    case "7":
                        change_animation(parseInt(data.item.value) + 55, 5, 6);
                        smlm_exposure_bol = false;
                        break;
                    case "6":
                        change_animation(parseInt(data.item.value) + 55, 5, 12);
                        smlm_exposure_bol = false;
                        break;
                    default:
                        change_animation(parseInt(data.item.value) + 55);
                        smlm_exposure_bol = false;
                }
            } else if (LFM_step_num == 133) {
                switch (data.item.value) {
                    case "9":
                        change_animation(parseInt(data.item.value) + 68, 5, 3);
                        break;
                    case "8":
                        change_animation(parseInt(data.item.value) + 68, 5, 6);
                        break;
                    case "7":
                        change_animation(parseInt(data.item.value) + 68, 5, 6);
                        break;
                    case "6":
                        change_animation(parseInt(data.item.value) + 68, 5, 12);
                        break;
                    case "4":
                        change_animation(parseInt(data.item.value) + 68);
                        next_step();
                        break;
                    default:
                        change_animation(parseInt(data.item.value) + 68);

                }
            }
        },
        disabled: true
    });

    $("#smlm-imgsize").selectmenu({
        select: function (event, data) {
            switch (data.item.value) {
                case "1":
                    smlm_size_bol = false;
                    smlm_data_ch1[0].swidth = 768;
                    smlm_data_ch1[0].sheight = 768;
                    change_animation(68, 5, 6);
                    break;
                case "2":
                    smlm_size_bol = false;
                    smlm_data_ch1[0].swidth = 512;
                    smlm_data_ch1[0].sheight = 512;
                    change_animation(67, 5, 6);
                    break;
                case "3":
                    smlm_size_bol = true;
                    smlm_data_ch1[0].swidth = 512;
                    smlm_data_ch1[0].sheight = 512;
                    change_animation(66, 5, 6);
                    break;
                case "4":
                    smlm_size_bol = false;
                    smlm_data_ch1[0].swidth = 512;
                    smlm_data_ch1[0].sheight = 512;
                    change_animation(65, 5, 6);
                    break;
            }
        },
        disabled: true
    });

    $("#smlm-frames").selectmenu({
        select: function (event, data) {
            if (data.item.value != "0") next_step();
        },
        disabled: true
    });

    $("#smlm-dataset").selectmenu({
        select: function (event, data) {
            switch (data.item.value) {
                case "1":
                    bufferCtx_LM_02.drawImage(smlm_canvas_r, 0, 0, w_h, w_h);
                    smlm_ctx_r.drawImage(sprites[96][11], 0, 0, w_h, w_h);
                    LFM_step_num = 139;
                    next_step();
                    break;
                case "2":
                    bufferCtx_LM_02.drawImage(smlm_canvas_r, 0, 0, w_h, w_h);
                    smlm_ctx_r.drawImage(sprites[99][11], 0, 0, w_h, w_h);
                    LFM_step_num = 149;
                    next_step();
                    break;
            }
        },
        disabled: true
    });

    $("#smlm-algorithm").selectmenu({
        select: function (event, data) {
            if (data.item.value == "1") next_step();
        },
        disabled: true
    });

    $("#smlm-display").selectmenu({
        select: function (event, data) {
            if (LFM_step_num == 143 || LFM_step_num == 144) {
                switch (data.item.value) {
                    case "1":
                        smlm_displayed_img = sprites[97][0];
                        break;
                    case "2":
                        smlm_displayed_img = sprites[97][1];
                        break;
                    case "3":
                        smlm_displayed_img = sprites[97][2];
                        break;
                    case "4":
                        smlm_displayed_img = sprites[97][3];
                        break;
                }
                if (data.item.value !== "0") {
                    smlm_displayed_id = `#${smlm_displayed_img.id}`;
                    draw_single(smlm_ctx_r, smlm_displayed_img);
                    smlm_displayed_img_143 = smlm_displayed_img;
                }
            }
            if (LFM_step_num == 143 && data.item.value != "0") {
                draw_single(smlm_ctx_l, sprites[97][4]);
                next_step();
            }
            if (LFM_step_num == 153 || LFM_step_num == 154) {
                switch (data.item.value) {
                    case "1":
                        smlm_displayed_img = sprites[100 + smlm_drift_switch][0];
                        console.log(smlm_displayed_img);
                        break;
                    case "2":
                        smlm_displayed_img = sprites[100 + smlm_drift_switch][1];
                        break;
                    case "3":
                        smlm_displayed_img = sprites[100 + smlm_drift_switch][2];
                        break;
                    case "4":
                        smlm_displayed_img = sprites[100 + smlm_drift_switch][3];
                        break;
                }
                if (data.item.value !== "0") {
                    smlm_displayed_id = `#${smlm_displayed_img.id}`;
                    draw_single(smlm_ctx_r, smlm_displayed_img);
                }
            }
            if ((LFM_step_num == 153) && data.item.value != "0") {
                draw_single(smlm_ctx_l, sprites[100][4]);
                next_step();
            }
        },
        disabled: true
    });

    // =======================  END END  ==================== //

});
triggerResize();
window.onresize = triggerResize;
// ======================= START ENABLE/DISABLE ======================== //

function reset_all_bf() {
    $("#polar-cover-layer").toggleClass("totally-hidden", true);
    $("#close-imaging").toggleClass("totally-hidden", true);
    dic_phase_ctx.clearRect(0, 0, w_h, w_h);
    deactivate_round_btn(".lfm-btn");
    deactivate_sqr_btn(".btn");
    $(".sqr-label").toggleClass("label-disabled", true);
    deactivate_slider(".slider");
    deactivate_condenserPos();
    deactivate_sqr_btn("#bf-back-btn");
    deactivate_sqr_btn("#modal-back-btn");
    reset_bf_focus();
    $("#bf-cfocus").slider("value", 0);
    $("#bf-caperture").slider("value", 77);
    $("#bf-moveslide").slider("value", 100);
    $("#exposure").slider("option", "max", 7);
    $(".mid-element").toggleClass("totally-hidden", true);
    $("#histogram-modal").toggleClass("totally-hidden", true);
    $("#lut-modal").toggleClass("totally-hidden", true);
    $("#imaging-modal").toggleClass("totally-hidden", true);
    $("#condenser-btn").click();
    LUT_bool = false;
    $("#conf-scenarios-modal").toggleClass("totally-hidden", true);
    rgb_filter = "RFP";
    rgb_sprite10x = 6;
    rgb_sprite40x = 21;
    rgb_sprite10x_lut = 7;
    rgb_sprite40x_lut = 25;
    $("#white-btn").toggleClass("totally-hidden", false);
    $("#lut-btn").toggleClass("totally-hidden", false);
    $("#bf-moveslide-range1").html("&ndash;");
    $("#bf-moveslide-range2").html("0");
    $("#bf-moveslide-range3").html("+");
    $("#bf-moveslide-ranges").toggleClass("totally-hidden", true);
    $("#condenserleft-div").toggleClass("current-control", false);
    return
}

var reset_bf_focus = () => {
    deactivate_slider("#bf-focus1");
    $("#bf-focus1").slider("value", 0);
    $("#bf-microimgs img").removeClass("bf-visible");
    $("#bf-microimgs img").eq(0).addClass("bf-visible");
}

var activate_condenserPos = () => {
    $(".cond-pos-div").toggleClass("div-disabled", false);
    $("#cond-pos-label").toggleClass("label-disabled", false);
    $("#condenserleft-div button").prop('disabled', false);
}

var deactivate_condenserPos = () => {
    $(".cond-pos-div").toggleClass("div-disabled", true);
    $("#cond-pos-label").toggleClass("label-disabled", true);
    $("#condenserleft-div button").prop('disabled', true);
}

var activate_round_btn = (dom_name, current = true) => {
    $($(dom_name).parent("div")).toggleClass("div-disabled", false);
    $(dom_name).toggleClass("btn-disabled", false);
    if ($(dom_name).hasClass("controls-btn-active") == false) $(dom_name).prop('disabled', false);
    if (current) $(dom_name).toggleClass("current-control", true);
}

var deactivate_round_btn = (dom_name) => {
    $($(dom_name).parent("div")).toggleClass("div-disabled", true);
    // $(dom_name).toggleClass("btn-disabled", true);
    $(dom_name).toggleClass("controls-btn-active", false);
    $(dom_name).toggleClass("btn-clickable", false);
    $(dom_name).prop('disabled', true);
    $(dom_name).prop('value', "off");
    $(dom_name).toggleClass("current-control", false);
}

var activate_sqr_btn = (dom_name, label_name) => {
    $(dom_name).toggleClass("btn-disabled", false);
    $(dom_name).prop('disabled', false);
    $(dom_name).css("cursor", "pointer");
    $(label_name).toggleClass("label-disabled", false);
    $(dom_name).toggleClass("current-control", true);
    $("#bf-back-btn").toggleClass("current-control", false);
    $("#modal-back-btn").toggleClass("current-control", false);
    $("#lp-btn").toggleClass("current-control", false);
    $("#smlm-lp-btn").toggleClass("current-control", false);
    $("#sted-lp-btn").toggleClass("current-control", false);
    $("#activities-btn").toggleClass("current-control", false);
}

var deactivate_sqr_btn = (dom_name, label_name) => {
    $(dom_name).toggleClass("btn-disabled", true);
    $(dom_name).prop('disabled', true);
    $(dom_name).css("cursor", "not-allowed");
    $(label_name).toggleClass("label-disabled", true);
    $(dom_name).toggleClass("btn-active", false);
    $(dom_name).prop('disabled', true);
    $(dom_name).prop('value', "off");
    $(dom_name).toggleClass("current-control", false);
}

var activate_slider = (dom_name) => {
    $(dom_name).slider("enable");
    $(dom_name + "-label").toggleClass("label-disabled", false);
    $(dom_name).toggleClass("current-slider", true);
}

var deactivate_slider = (dom_name) => {
    $(dom_name).slider("disable");
    $(dom_name + "-label").toggleClass("label-disabled", true);
    $(dom_name).toggleClass("current-slider", false);
}

var reset_slider = (dom_name, val = 0) => {
    $(dom_name).slider("value", val);
    let handle = $(`${dom_name} .ui-slider-handle`);
    handle.text("");
}

const deactivate_channel = (id) => {
    let container = document.getElementById(id).querySelectorAll(".slider");
    for (let _id of container) {
        console.log(_id.id);
        $("#" + _id.id).slider("disable");
        $("#" + id).toggleClass("disabled-channel", true);
    }
};

const activate_channel = (id) => {
    let container = document.getElementById(id).querySelectorAll(".slider");
    for (let _id of container) {
        $("#" + _id.id).slider("enable");
        $("#" + id).toggleClass("disabled-channel", false);
    }
};


const totally_deactivate_channel = (id) => {
    let container = document.getElementById(id).querySelectorAll(".slider");
    for (let _id of container) {
        $("#" + _id.id).slider("disable");
        $("#" + id + " .channel-slider").css('opacity', '0.35');
        $("#" + id).toggleClass("disabled-channel", true);
    }
};
const totally_activate_channel = (id) => {
    let container = document.getElementById(id).querySelectorAll(".slider");
    for (let _id of container) {
        $("#" + _id.id).slider("enable");
        $("#" + id + " .channel-slider").css('opacity', '1');
        $("#" + id).toggleClass("disabled-channel", false);
    }
};

var activate_dd = (dom_name) => {
    $(dom_name).selectmenu("enable");
    $(dom_name + "-label").toggleClass("label-disabled", false);
    $(dom_name + "-button").toggleClass("current-control", true);
}

var deactivate_dd = (dom_name) => {
    $(dom_name).selectmenu("disable");
    $(dom_name + "-label").toggleClass("label-disabled", true);
    $(dom_name + "-button").toggleClass("current-control", false);
}

var reset_dd = (dom_name, enabled_option, selected_option = 0) => {
    $(`${dom_name} option`).removeAttr("selected");
    $(`${dom_name} option`).attr("disabled", true);
    $(`${dom_name}>option:eq(${enabled_option})`).attr("disabled", false);
    $(`${dom_name}>option:eq(${selected_option})`).attr("selected", "selected");
    $(`${dom_name}`).val(`${selected_option}`);
    $(`${dom_name}`).selectmenu("refresh");
}

var active_live_btn = (dom_name = "#live-btn") => {
    $(dom_name).toggleClass("btn-clickable", true);
    $(dom_name).prop('disabled', false);
    $(dom_name).css("cursor", "");
    $(dom_name).toggleClass("current-control", true);
}

var unhighlight_live_btn = (dom_name = "#live-btn") => {
    $(dom_name).prop('disabled', true);
    $(dom_name).css("cursor", "not-allowed");
    $(dom_name).toggleClass("current-control", false);
}
var inactive_live_btn = (dom_name = "#live-btn") => {
    deactivate_round_btn(dom_name);
    $(dom_name).prop('value', "on");
    $(dom_name).toggleClass("btn-disabled", false);
}
//// =======================  END END  ==================== //

// ======================= START ======================== //
const channelCheck = (thisCheckbox, thisChannel) => {
    let cursor = $("#" + thisCheckbox.id).css('cursor');
    if (cursor == "pointer") {
        if (thisCheckbox.checked) {
            $("#" + thisChannel).toggleClass("disabled-channel", false);
            // LFM_step_num == 124 ? smlm_ch1_on() : next_step();
            switch (LFM_step_num) {
                case 124:
                    smlm_ch1_on();
                    break;
                case 160:
                    sted_ch1_on();
                    break;
                default:
                    next_step();
            }
        } else {
            totally_deactivate_channel(thisChannel);
            $("#" + thisCheckbox.id).prop("checked", false);
            $("#" + thisCheckbox.id).prop('disabled', true);
        }
    } else {
        $("#" + thisCheckbox.id).prop("checked", true);
    }
    thisCheckbox.style.cursor = "not-allowed";
};
// =======================  END END  ==================== //

// ======================= START ======================== //
const smlm_drift_fun = () => {
    smlm_drift_bol = !smlm_drift_bol;
    (smlm_drift_bol == true) ? smlm_drift_switch = 1: smlm_drift_switch = 0;
    smlm_displayed_img = sprites[100 + smlm_drift_switch][($("#smlm-display").val()) - 1];
    smlm_displayed_id = `#${smlm_displayed_img.id}`;
    draw_single(smlm_ctx_r, smlm_displayed_img);
    next_step();
};
// =======================  END END  ==================== //
// ======================= START DRAG AND DROP SAMPLE ======================== //

const dragPattern = (id, origin, next_fun, frame = ".sample-frame", drag_out = false) => {
    let bound = "#svg-dd-sample";
    let drag = id;
    let drop;
    drag_out ? drop = frame : drop = ".dropsample";
    let _scale;
    drag_out ? _scale = 0.3 : _scale = 1;
    let fade_out;
    drag_out ? fade_out = 0 : fade_out = 0.5;
    let rock_sample = "#polar-rock";
    let polar_sample = "#polar-cell";

    $(bound).toggleClass("totally-hidden", false);
    let draggableInstance = Draggable.create(drag, {
        bounds: bound,
        onDragStart: function () {
            if (drag_out) {
                $("#sample-plate").toggleClass("totally-hidden", true);
                polar_rock_bool ? $("#polar-rock").css("opacity", 1) : $("#polar-cell").css("opacity", 1);
            }
        },
        onDrag: function () {
            if (this.hitTest(drop)) {
                $(drag).css("filter", "url(#dragfilter)");
            } else {
                $(drag).css("filter", "none");
            }
        },
        onDragEnd: function () {
            if (this.hitTest(drop)) {
                this.target.id == "polar-rock" ? polar_rock_bool = true : polar_rock_bool = false;
                if (LFM_step_num == 2) {
                    $(".dropsample").css("fill", "cyan");
                } else {
                    $(".dropsample").css("fill", "pink");
                }
                $(".dropsample").toggleClass("sample-highlight", true);
                $(frame).toggleClass("totally-hidden", true);
                $(polar_sample).toggleClass("totally-hidden", false);
                $(rock_sample).toggleClass("totally-hidden", false);
                gsap.to(drop, {
                    opacity: 0.5
                });
                gsap.to(this.target, {
                    duration: fade_out,
                    opacity: 0,
                    scale: _scale,
                    svgOrigin: origin,
                    onComplete: function () {
                        next_fun();
                        draggableInstance[0].kill(); // Destroy the Draggable instance
                        return
                    }
                })
            }
        }
    });
}

// ======================= END ======================== //
// ======================= START SQRD BTNS ======================== //
$('.btn').click(function (e) {
    if (e.target.value == "off") {
        e.target.value = "on";
        $("#" + e.target.id).toggleClass("btn-active", true);
    } else {
        e.target.value = "off";
        $("#" + e.target.id).toggleClass("btn-active", false);
    }
    e.target.disabled = true;
    $("#" + e.target.id).toggleClass("current-control", false);
    switch (e.target.id) {
        case "10x-btn":
            next_step();
            break;
        case "40x-btn":
            $('#bf-mid-img').removeAttr('src');
            if (LFM_step_num == 20) {
                deactivate_sqr_btn("#10x-btn");
                set_microimgs_fun(3, 8, "#bf_40xset01_9");
                $("#bf-focus1").slider("option", "max", 80);
                $("#bf-focus1").slider("value", 80);
                activate_slider("#bf-focus1");
                $("#histogram-modal").toggleClass("totally-hidden", true);
                $("#imaging-modal").toggleClass("totally-hidden", true);
                $("#exposure").slider("option", "max", 11);
                $("#exposure").slider("value", 9);
                deactivate_sqr_btn("#white-btn");
                deactivate_sqr_btn("#lut-btn");
                deactivate_sqr_btn("#bf-capture-btn");
                deactivate_sqr_btn("#imgsoft-btn");
            }
            if (LFM_step_num == 32) {
                $("#overlay10-modal").toggleClass("totally-hidden", true);
                rgb_sprite40x = 21;
                rgb_sprite40x_lut = 25;
                rgb_filter = "DAPI"
                set_microimgs_fun(rgb_sprite40x, 10, "#" + rgb_filter + "_40x_2");
                set_histogram_fun(rgb_sprite40x_lut, 10, "#" + rgb_filter + "_40x_lut_2");
                $("#exposure").slider("option", "max", 10);
                $("#exposure").slider("value", 1);
                deactivate_sqr_btn("#lut-btn");
                deactivate_sqr_btn("#bf-capture-btn");
            }
            if (LFM_step_num == 211) {
                deactivate_slider("#bf-moveslide");
                $("#10x-btn").toggleClass("btn-active", false);
                $("#10x-btn").val("off");
                $("#bf-moveslide").slider("value", 72);

                dic_max_bright = new_dic_max_bright;
                dic_true_bright = 63;
                modes_bright_val = $("#bf-lintensity").slider("value");

                dic_true_focus = 36;
                dic_phase_focus_val = $("#bf-focus1").slider("value");

                current_dic = dic_23;
                modes_set_img_filters();
                modes_storaged_bright_val["step_" + (LFM_step_num - 1)] = modes_bright_val;
            }
            if (LFM_step_num == 230) {
                $("#10x-btn").toggleClass("btn-active", false);
                $("#10x-btn").val("off");

                dic_max_bright = new_dic_max_bright;
                dic_true_bright = 45;
                modes_bright_val = $("#bf-lintensity").slider("value");

                dic_true_focus = 46;
                dic_phase_focus_val = $("#bf-focus1").slider("value");

                current_dic = phase_3;
                modes_set_img_filters();
                modes_storaged_bright_val["step_" + (LFM_step_num - 1)] = modes_bright_val;
            }
            if (LFM_step_num == 265) {
                $("#10x-btn").toggleClass("btn-active", false);
                $("#10x-btn").val("off");

                dic_max_bright = new_dic_max_bright;
                dic_true_bright = 50;
                modes_bright_val = $("#bf-lintensity").slider("value") * 1.5;

                dic_true_focus = 50;
                dic_phase_focus_val = $("#bf-focus1").slider("value");

                current_dic = dark_3;
                modes_set_img_filters();
                modes_storaged_bright_val["step_" + (LFM_step_num - 1)] = modes_bright_val;
            }
            next_step();
            break;
        case "eyepiece-btn":
            $("#eyepiece-btn").toggleClass("btn-active", false);
            modes_storaged_bright_val["step_" + (LFM_step_num - 1)] = modes_bright_val;
            if (e.target.value == "off") {
                $("#eyepiece-btn").html("REMOVE");
                if (LFM_step_num < 38) replace_eyepiece();
                if ([228, 239, 261, 274].includes(LFM_step_num)) next_step();
            } else {
                $("#eyepiece-btn").html("REPLACE");
                if (LFM_step_num < 38) remove_eyepiece();
                if ([223, 234, 256, 269].includes(LFM_step_num)) next_step();
            }
            break;
        case "bf-back-btn":
            e.target.disabled = false;
            $("#bf-back-btn").toggleClass("btn-active", false);
            LFM_step_num -= 2;
            go_back();
            next_step();
            break;
        case "imgsoft-btn":
            $("#imaging-modal").toggleClass("totally-hidden", false);
            if ([249, 250].includes(LFM_step_num)) return;
            if (LFM_step_num == 15) {
                $("#exposure").slider("option", "max", 7);
                $("#exposure").slider("value", 2);
            }
            if (LFM_step_num == 22) {
                $("#exposure-to").html("60ms");
                set_microimgs_fun(4, 11, "#bf_40xset02_10");
                $("#exposure").slider("value", 9);
            }
            if (LFM_step_num == 28) {
                activate_slider("#exposure");
                $("#exposure-vals p").toggleClass("label-disabled", false);
            }
            if (LFM_step_num == 263) {
                modes_storaged_bright_val["step_" + (LFM_step_num - 1)] = modes_bright_val;
            }
            next_step();

            break;
        case "white-btn":
            $('#bf-wh-balance').attr('src', bf_set01_12.src);
            next_step();
            break;
        case "lut-btn":
            activate_slider("#exposure");
            $("#exposure").toggleClass("current-slider", false);
            (LFM_step_num < 25) ? $("#histogram-modal").toggleClass("totally-hidden", false): $("#lut-modal").toggleClass("totally-hidden", false);
            if (LFM_step_num == 19) {
                $("#histogram-svg").attr("viewBox", "0 0 2005 1185");

                $("#spectrum-bar-1").toggleClass("totally-hidden", false);
                $("#spectrum-bar-2").toggleClass("totally-hidden", true);
                $("#spectrum-bar-3").toggleClass("totally-hidden", true);

                $("#histogram-bf-10x-frame").toggleClass("totally-hidden", false);
                $("#histogram-bf-40x-frame").toggleClass("totally-hidden", true);
                $("#histogram-fluo-frame").toggleClass("totally-hidden", true);
                $("#bf-microimgs #bf_set02_1").replaceWith(sprites[2][0]);
                $("#bf-microimgs #bf_set02_6").replaceWith(sprites[2][1]);
                $("#bf-microimgs #bf_set02_7").replaceWith(sprites[2][2]);
                $("#bf-microimgs #bf_set02_8").replaceWith(sprites[2][3]);
                $("#bf-microimgs img").removeAttr("style");
                $("#bf-microimgs img").removeClass("bf-visible");
                let visible_child = $("#exposure").slider("option", "value");
                $("#bf-microimgs img:eq(" + visible_child + ")").addClass("bf-visible");
            }
            if (LFM_step_num == 24) {
                $("#histogram-svg").attr("viewBox", "0 0 2005 573");

                $("#spectrum-bar-2").toggleClass("totally-hidden", false);
                $("#spectrum-bar-1").toggleClass("totally-hidden", true);
                $("#spectrum-bar-3").toggleClass("totally-hidden", true);

                $("#histogram-bf-40x-frame").toggleClass("totally-hidden", false);
                $("#histogram-bf-10x-frame").toggleClass("totally-hidden", true);
                $("#histogram-fluo-frame").toggleClass("totally-hidden", true);
                $("#bf-microimgs #bf_40xset02_1").replaceWith(sprites[5][0]);
                $("#bf-microimgs #bf_40xset02_9").replaceWith(sprites[5][1]);
                $("#bf-microimgs #bf_40xset02_10").replaceWith(sprites[5][2]);
                $("#bf-microimgs #bf_40xset02_11").replaceWith(sprites[5][3]);
                $("#bf-microimgs #bf_40xset02_12").replaceWith(sprites[5][4]);
                $("#bf-microimgs img").removeAttr("style");
                $("#bf-microimgs img").removeClass("bf-visible");
                let visible_child = $("#exposure").slider("option", "value");
                $("#bf-microimgs img:eq(" + visible_child + ")").addClass("bf-visible");
            }
            if (LFM_step_num == 30) {
                $("#histogram-svg").attr("viewBox", "-50 -50 2105 620");

                $("#spectrum-bar-3").toggleClass("totally-hidden", false);
                $("#spectrum-bar-1").toggleClass("totally-hidden", true);
                $("#spectrum-bar-2").toggleClass("totally-hidden", true);

                $("#histogram-fluo-frame").toggleClass("totally-hidden", false);
                $("#histogram-bf-40x-frame").toggleClass("totally-hidden", true);
                $("#histogram-bf-10x-frame").toggleClass("totally-hidden", true);
            }
            if ((LFM_step_num == 35) || (LFM_step_num == 36) || (LFM_step_num == 37)) {
                let fluo_40exposure = $("#exposure").slider("value");
                fluo_40exposure += 1;
                set_microimgs_fun(rgb_sprite40x, 10, "#" + rgb_filter + "_40x_" + fluo_40exposure);
                set_histogram_fun(rgb_sprite40x_lut, 10, "#" + rgb_filter + "_40x_lut_" + fluo_40exposure);
            }
            if (LFM_step_num == 35) next_step();
            activate_sqr_btn("#bf-capture-btn");
            LUT_bool = true;
            break;
        case "bf-capture-btn":
            if ([217, 241, 249, 250, 264, 278].includes(LFM_step_num)) {
                saveCANVAS(dic_phase_canvas, 'image from the LFM simulator - www.myscope.training.jpg');
            } else {
                saveIMG('image from the LFM simulator - www.myscope.training.jpg');
            }
            deactivate_sqr_btn("#bf-capture-btn");
            activate_sqr_btn("#bf-capture-btn");
            $("#bf-capture-btn").toggleClass("current-control", false);
            if ([19, 24, 30, 36, 249].includes(LFM_step_num)) next_step();
            break;
        case "fluograph-btn":
            $("#fluograph-modal").toggleClass("totally-hidden", true);
            deactivate_sqr_btn("#fluograph-btn");
            activate_sqr_btn("#fluograph-btn");
            next_step();
            break;
        case "bottomz-btn":
            $("#bottomz-label").css('opacity', '0');
            next_step();
            break;
        case "topz-btn":
            $("#topz-label").css('opacity', '0');
            $("#range .stats-value .stat-title").css('opacity', '1');
            $("#range").toggleClass("stats-disabled", false);
            next_step();
            break;
        case "activities-btn":
            $("#conf-scenarios-modal").toggleClass("totally-hidden", false);
            break;
        case "lp-btn":
            $("#conf-svg-modal").toggleClass("totally-hidden", false);
            break;
        case "smlm-lp-btn":
            $("#smlm-svg-modal").toggleClass("totally-hidden", false);
            break;
        case "sted-lp-btn":
            $("#sted-svg-modal").toggleClass("totally-hidden", false);
            break;
        case "10rfp-btn":
            $("#overlay10-top-l").toggleClass("not-visible", false);
            break;
        case "10gfp-btn":
            $("#overlay10-top-r").toggleClass("not-visible", false);
            break;
        case "10dapi-btn":
            $("#overlay10-bottom-l").toggleClass("not-visible", false);
            break;
        case "10overlay-btn":
            $("#overlay10-bottom-r").toggleClass("not-visible", false);
            break;
        case "40rfp-btn":
            $("#overlay40-top-l").toggleClass("not-visible", false);
            break;
        case "40gfp-btn":
            $("#overlay40-top-r").toggleClass("not-visible", false);
            break;
        case "40dapi-btn":
            $("#overlay40-bottom-l").toggleClass("not-visible", false);
            break;
        case "40overlay-btn":
            $("#overlay40-bottom-r").toggleClass("not-visible", false);
            break;
        case "modal-back-btn":
            e.target.disabled = false;
            $("#modal-back-btn").toggleClass("btn-active", false);
            LFM_step_num -= 2;
            go_back();
            next_step();
            break;
        case "capture-sted-lightpath":
            e.target.disabled = false;
            $("#capture-sted-lightpath").toggleClass("btn-active", false);
            let a = document.createElement('a');
            const localized = ['ru','zh'].includes(document.documentElement.lang);
            if (localized) {
                const diagram = sted_lightPath.cloneNode(true);
                diagram.querySelectorAll('script,foreignObject').forEach(el => el.remove());
                diagram.setAttribute('width','1240');
                diagram.setAttribute('height','1120');
                const xml = new XMLSerializer().serializeToString(diagram);
                a.href = URL.createObjectURL(new Blob([xml], {type:'image/svg+xml'}));
                setTimeout(() => URL.revokeObjectURL(a.href), 2000);
            } else a.href = sted_lightpath_imgName;
            a.download = localized ? 'STED.svg' : 'lightpath';
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            break;
        default:
            //        code block
    }
});
// ======================= END ======================== //
// ======================= START ROUND BTNS ======================== //
$('.lfm-btn').click(function (e) {
    e.preventDefault();
    $("#" + e.target.id).toggleClass("current-control", false);
    switch (e.target.id) {
        case "halogen-btn":
            LFM_step_num = 4;
            next_step();
            break;
        case "mercury-btn":
            $("#exposure").slider("option", "max", 12);
            $("#exposure").slider("value", 5);
            LFM_step_num = 26;
            next_step();
            break;
        case "live-btn":
            tvCounter = 2;
            switch (LFM_step_num) {
                case 45:
                    displayed_img = sprites[26][0];
                    tvCounter = 2;
                    fRate = 6;
                    raster_it();
                    ch3_lightpath_fn();
                    next_step();
                    break;
                case 51:
                case 64:
                case 68:
                case 81:
                case 85:
                case 91:
                case 97:
                    $("#single-light-path .light-path").css('opacity', '0');
                    fRate = 6;
                    cancelAnimationFrame(rasterEffect);
                    draw_single();
                    next_step();
                    break;
                case 57:
                    displayed_img = sprites[30][9];
                    tvCounter = 2;
                    fRate = 6;
                    ch3_lightpath_fn();
                    raster_it();
                    next_step();
                    break;
                case 66:
                    tvCounter = 2;
                    fRate = 6;
                    ch3_lightpath_fn();
                    raster_it();
                    next_step();
                    break;
                case 80:
                    tvCounter = 2;
                    fRate = 12;
                    ch3_lightpath_fn();
                    raster_it();
                    next_step();
                    break;
                case 84:
                    tvCounter = 2;
                    fRate = 2;
                    ch3_lightpath_fn();
                    raster_it();
                    next_step();
                    break;
                case 89:
                    displayed_img = sprites[36][0];
                    tvCounter = 2;
                    ch3_lightpath_fn();
                    raster_it();
                    next_step();
                    break;
                case 92:
                    parrays_bool = !parrays_bool;
                    if (parrays_bool) {
                        ch3_lightpath_fn();
                        raster_zoom();
                        $("#live-btn").toggleClass("btn-clickable", true);
                        $("#live-btn").prop('disabled', false);
                        $("#live-btn").css("cursor", "");
                    } else {
                        $("#single-light-path .light-path").css('opacity', '0');
                        cancelAnimationFrame(rasterZoomEffect);
                        deactivate_round_btn("#live-btn");
                        $("#live-btn").prop('value', "on");
                        $("#live-btn").toggleClass("btn-disabled", false);
                        activate_round_btn("#capture-btn");
                    }
                    break;
                case 96:
                    displayed_img = sprites[37][0];
                    $("#single-light-path .light-path").css('opacity', '1');
                    tvCounter = 2;
                    fRate = 6;
                    ch3_lightpath_fn();
                    raster_it();
                    next_step();
                    break;
                case 99:
                    displayed_img_r = sprites[37][1];
                    tvCounter = 2;
                    fRate = 3;
                    $("#simultaneous-light-path .light-path").css('opacity', '1');
                    $("#single-light-path .light-path").css('opacity', '0');
                    raster_it();
                    raster_it_r();
                    next_step();
                    break;
                case 100:
                    tvCounter = 2;
                    //                    fRate = 6;
                    $("#simultaneous-light-path .light-path").css('opacity', '0');
                    cancelAnimationFrame(rasterEffect);
                    cancelAnimationFrame(rasterEffect_r);
                    draw_single();
                    draw_single(ctx_r, sprites[37][1]);
                    next_step();
                    break;
                case 105:
                    ctx_l.clearRect(0, 0, w_h, w_h);
                    ctx_r.clearRect(0, 0, w_h, w_h);
                    ctx_f.clearRect(0, 0, w_h, w_h);
                    displayed_img = sprites[37][6];
                    displayed_img_r = sprites[37][3];
                    displayed_img_f = sprites[37][4];
                    $("#canvasf-modal").toggleClass("totally-hidden", false);
                    tvCounter = 2;
                    fRate = 6;
                    ch2_lightpath_fn();
                    raster_it(true, true);
                    next_step();
                    break;
                case 106:
                    $("#single-light-path .light-path").css('opacity', '0');
                    tvCounter = 2;
                    fRate = 6;
                    if (rasterEffect != undefined) cancelAnimationFrame(rasterEffect);
                    if (rasterEffect_r != undefined) cancelAnimationFrame(rasterEffect_r);
                    if (rasterEffect_f != undefined) cancelAnimationFrame(rasterEffect_f);
                    draw_single();
                    draw_single(ctx_r, sprites[37][3]);
                    draw_single(ctx_f, sprites[37][4]);
                    next_step();
                    break;
                case 108:
                    ctx_l.clearRect(0, 0, w_h, w_h);
                    ctx_r.clearRect(0, 0, w_h, w_h);
                    displayed_img = sprites[38][96];
                    tvCounter = 2;
                    fRate = 6;
                    ch3_lightpath_fn();
                    raster_it();
                    next_step();
                    break;
                case 112:
                    fRate = 6;
                    $("#single-light-path .light-path").css('opacity', '0');
                    cancelAnimationFrame(rasterEffect);
                    draw_single(ctx_l, displayed_img);
                    next_step();
                    break;
            }
            break;
        case "capture-btn":
            tvCounter = 2;
            $("#confocal-txt").html("Please wait while the image scans");
            $("#conf-txt-modal").toggleClass("totally-hidden", false);
            $("#capture-btn").prop('disabled', true);
            if (LFM_step_num === 82) {
                fRate = 12;
                ch3_lightpath_fn();
                raster_it(true, true);
            } else if (LFM_step_num === 86) {
                fRate = 2;
                ch3_lightpath_fn();
                raster_it(true, true);
            } else if (LFM_step_num === 92) {
                $("#zoom").slider("disable");
                ch3_lightpath_fn();
                raster_zoom(true);
            } else if (LFM_step_num === 101) {
                $("#simultaneous-light-path .light-path").css('opacity', '1');
                raster_it(true, true);
                raster_it_r(true, true);
            } else if (LFM_step_num === 103) {
                ch3_lightpath_fn();
                raster_it(true, true);
            } else if (LFM_step_num === 107) {
                ch2_lightpath_fn();
                raster_it(true, true);
            } else {
                ch3_lightpath_fn();
                raster_it(true, true);
            }
            break;
        case "capturez-btn":
            fRate = 20;
            tvCounter = 2;
            $("#confocal-txt").html("Please wait while the image scans");
            $("#conf-txt-modal").toggleClass("totally-hidden", false);
            $("#capturez-btn").prop('disabled', true);

            switch (LFM_step_num) {
                case 113:
                    raster_z_l();
                    ch3_lightpath_fn();
                    break;
                case 116:
                    raster_z_l(39, 0, 25);
                    ch3_lightpath_fn();
                    break;
                case 120:
                    displayed_img = sprites[40][0];
                    displayed_img_f = sprites[41][0];
                    raster_z_l(40, 0, 25);
                    ch2_lightpath_fn();
                    break;
            }
            console.log({
                fRate
            });
            break;
        case "smlm-live-btn":
            tvCounter = 2;
            switch (LFM_step_num) {
                case 123:
                    $("#smlm-light-path .light-path").css('opacity', '1');
                    next_step();
                    break;
                case 128:
                    $("#smlm-light-path .light-path").css('opacity', '0');
                    stop_imgSeqAnimation(0);
                    next_step();
                    break;
                case 130:
                    $("#smlm-light-path .light-path").css('opacity', '1');
                    change_animation(67, 5, 6);
                    LFM_step_num = 131;
                    next_step();
                    break;
                case 135:
                    $("#smlm-light-path .light-path").css('opacity', '0');
                    stop_imgSeqAnimation(0);
                    draw_single(smlm_ctx_l, sprites[95][0]);
                    next_step();
                    break;
            }
            break;
        case "smlm-capture-btn":
            if (LFM_step_num === 129) {
                $("#smlm-light-path .light-path").css('opacity', '1');
                saveIMG('image from the LFM simulator - www.myscope.training.jpg', '#smlm_5_8_4');
                next_step();
            }
            break;
        case "smlm-capturesmlm-btn":
            $("#smlm-light-path .light-path").css('opacity', '1');
            $("#smlm-capturesmlm-btn").prop('disabled', true);
            playCanvasVideo();
            let waitInstruction = "Please wait while SMLM image is captured. Individual frames appear in the left-hand window and the cumulative image appears in the right-hand window.";
            if (LFM_step_num === 137) waitInstruction += "<br>The video is shown 8x faster than the real capture rate.";
            $("#modal-instructions-txt").html(waitInstruction);
            break;
        case "smlm-processsmlm-btn":
            $("#smlm-light-path .light-path").css('opacity', '1');
            $("#smlm-processsmlm-btn").prop('disabled', true);
            playCanvasVideo();
            $("#modal-instructions-txt").html("Please wait while the SMLM image is processed. Individual frames from your captured data set appear in the left-hand window as they are processed, and the accumulated super-resolution image appears in the right-hand window.");
            break;
        case "sted-live-btn":
            tvCounter = 2;
            fRate = 16;
            switch (LFM_step_num) {
                case 161:
                    displayed_img = sprites[103][0];
                    raster_it(false, true, sted_ctx_l);
                    $("#sted-light-path #sted-fluorescence-path").css('opacity', '1');
                    $("#sted-light-path #sted-exc-laser-path").css('opacity', '1');
                    $("#capture-sted-lightpath").css('opacity', '1');
                    sted_lightpath_imgName = "images/simulator/LM/micrographs/sted/stedoff-path.jpg";
                    next_step();
                    break;
                case 164:
                    $("#sted-light-path #sted-fluorescence-path").css('opacity', '0');
                    $("#sted-light-path #sted-exc-laser-path").css('opacity', '0');
                    $("#capture-sted-lightpath").css('opacity', '0');
                    cancelAnimationFrame(rasterEffect);
                    draw_single(sted_ctx_l);
                    next_step();
                    break;
            }
            break;
        case "sted-capture-btn":
            tvCounter = 2;
            $("#confocal-txt").html("Please wait while the image scans");
            $("#conf-txt-modal").toggleClass("totally-hidden", false);
            $("#sted-capture-btn").prop('disabled', true);
            $("#sted-light-path .light-path").css('opacity', '1');
            $("#capture-sted-lightpath").css('opacity', '1');
            sted_lightpath_imgName = "images/simulator/LM/micrographs/sted/sted-path.jpg";
            switch (LFM_step_num) {
                case 165:
                    fRate = 8;
                    sted_lightpath_imgName = "images/simulator/LM/micrographs/sted/stedoff-path.jpg";
                    $("#sted-light-path #sted-laser-path").css('opacity', '0');
                    displayed_img = sprites[103][1];
                    break;
                case 170:
                    fRate = 1;
                    displayed_img = sprites[103][2];
                    break;
                case 173:
                    fRate = 1;
                    displayed_img = sprites[103][3];
                    break;
                case 178:
                    fRate = 0.5;
                    displayed_img = sprites[103][4];
                    break;
                case 189:
                    fRate = 1;
                    displayed_img = sprites[103][60];
                    break;
                case 192:
                case 195:
                case 201:
                    fRate = 1;
                    break;
                case 203:
                    Laccum_bool = temp_Laccum_bool;
                    stedExc = temp_stedExc;
                    stedLaser = temp_stedLaser;
                    (Laccum_bool == 0) ? fRate = 1: fRate = 0.5;
                    if (stedLaser == 0) {
                        sted_lightpath_imgName = "images/simulator/LM/micrographs/sted/stedoff-path.jpg";
                        $("#sted-light-path #sted-laser-path").css('opacity', '0');
                    }
                    freeMode_imgs();
                    break;
            }
            $('#transparent-div').toggleClass('totally-hidden', false);
            raster_it(true, true, sted_ctx_l);
            break;
        case "sted-autoscale-btn":
            autoscale_bool = autoscale_bool === 0 ? 1 : 0;
            $("#sted-autoscale-btn").prop('disabled', true);
            switch (LFM_step_num) {
                case 174:
                    displayed_img = sprites[103][11];
                    // sted_ch1_lightpath_fn(); ??????????
                    next_step();
                    break;
                case 176:
                    displayed_img = sprites[103][3];
                    // sted_ch1_lightpath_fn(); ??????????
                    next_step();
                    break;
                default:
                    if (LFM_step_num >= 190) {
                        freeMode_imgs();
                        $("#sted-autoscale-btn").prop('disabled', false);
                    }
                    break;
            }
            draw_single(sted_ctx_l, displayed_img);
            break;
        case "sted-deconvolution-btn":
            $("#sted-deconvolution-btn").prop('disabled', true);
            switch (LFM_step_num) {
                case 180:
                    displayed_img = sprites[103][8];
                    draw_single(sted_ctx_l, displayed_img);
                    // sted_ch1_lightpath_fn(); ??????????
                    next_step();
                    break;
                case 186:
                    displayed_img = sprites[103][19];
                    draw_single(sted_ctx_l, displayed_img);
                    // sted_ch1_lightpath_fn(); ??????????
                    next_step();
                    break;
                default:
                    if (LFM_step_num >= 187) {
                        if (LFM_step_num !== 208) {
                            next_step();
                        } else {
                            $("#sted-deconvolution-btn").prop('disabled', false);
                        }
                    }
                    break;
            }
            break;
        case "bf-insert-btn1":
            $("#bf-insert-btn1").prop('disabled', true);
            if (LFM_step_num < 218) {
                insert_dic_10();
                extract_dic_40();
            }
            if (LFM_step_num == 222) {
                rotate_dic_prism();
                modes_storaged_bright_val["step_" + (LFM_step_num - 1)] = modes_bright_val;
            }
            next_step();
            break;
        case "bf-insert-btn2":
            if (LFM_step_num < 218) {
                insert_dic_40();
                extract_dic_10();
            }
            $("#bf-insert-btn2").prop('disabled', true);
            $("#bf-insert-btn1").toggleClass("controls-btn-active", false);
            $("#bf-insert-btn1").val("off");
            if (LFM_step_num == 212) current_dic = dic_24;
            if (LFM_step_num == 233) {
                rotate_dic_prism();
                current_dic = phase_4;
            }
            if (LFM_step_num == 255) {
                rotate_dic_prism();
            }
            modes_set_img_filters();
            if ([212, 233, 255].includes(LFM_step_num)) modes_storaged_bright_val["step_" + (LFM_step_num - 1)] = modes_bright_val;
            next_step();
            break;
        case "bf-insert-btn3":
            $("#bf-insert-btn3").prop('disabled', true);
            modes_storaged_bright_val["step_" + (LFM_step_num - 1)] = modes_bright_val;
            // if (LFM_step_num == 246) modes_storaged_bright_val["step_" + (LFM_step_num - 1)] = modes_bright_val;
            if (LFM_step_num == 268) {
                $("#bf-insert-btn2").toggleClass("controls-btn-active", false);
                $("#bf-insert-btn2").val("off");
                deactivate_round_btn("#bf-insert-btn2");
                rotate_dic_prism();
                next_step();
            } else{
                insert_dic_polar();
            }
            break;
        case "bf-insert-btn4":
            $("#bf-insert-btn4").prop('disabled', true);
            if (LFM_step_num < 218) {
                rotate_dic_prism();
            }
            if ([224, 227, 235, 238, 257, 260, 270, 273].includes(LFM_step_num)) next_step();
            break;
        default:
    }
    if (e.target.value == "off") {
        e.target.value = "on";
        $("#" + e.target.id).toggleClass("controls-btn-active", true);
        if (LFM_step_num == 187) {
            $("#sted-autoscale-btn").css("cursor", "pointer");
        }
        if (LFM_step_num == 208) {
            $("#sted-autoscale-btn").css("cursor", "pointer");
            $("#sted-deconvolution-btn").css("cursor", "pointer");
        }
    } else {
        e.target.value = "off";
        $("#" + e.target.id).toggleClass("controls-btn-active", false);
    }
    $("#fps-txt").html((fRate / 12).toFixed(3));
    if (LFM_step_num == 205) {
        if ($('#bf-insert-btn3').val() === 'on' && $('#bf-insert-btn4').val() === 'on') {
            next_step();
        }

    }
});
// ======================= END ======================== //
// ======================= START ======================== //
$("#channel-2-checkbox").change(function () {
    if (!this.checked) {
        $("#label-l").html("");
        if (!$("#channel-4-checkbox").is(":checked")) {
            $("#ost-txt").html("1.45&#181;m");
            $("#channel-2 div.channel-div").toggleClass("current-control", false);
            $("#channel-4 div.channel-div").toggleClass("current-control", false);
            activate_round_btn("#live-btn");
        } else {
            $("#channel-2 div.channel-div").toggleClass("current-control", false);
        }
    }
});
// ======================= END ======================== //
// ======================= START ======================== //
$("#channel-4-checkbox").change(function () {
    if (!this.checked) {
        $("#canvasf-modal").toggleClass("totally-hidden", true);
        if (!$("#channel-2-checkbox").is(":checked")) {
            $("#ost-txt").html("1.45&#181;m");
            $("#channel-2 div.channel-div").toggleClass("current-control", false);
            $("#channel-4 div.channel-div").toggleClass("current-control", false);
            activate_round_btn("#live-btn");
        } else {
            $("#channel-4 div.channel-div").toggleClass("current-control", false);
        }
    }
});
// ======================= END ======================== //
function rock_info_popup() {
    $("#info-txt-modal").toggleClass("totally-hidden", false);
}
// ======================= START BUTTONS======================== //
$("#condenser-btn").click(() => {
    $("#imaging-tab").toggleClass("totally-hidden", true);
    $("#condenser-tab").toggleClass("totally-hidden", false);
});
$("#imaging-btn").click(() => {
    $("#condenser-tab").toggleClass("totally-hidden", true);
    $("#imaging-tab").toggleClass("totally-hidden", false);
});

$("#close-resize").click(() => {
    $("#modal-resize").toggleClass("totally-hidden", true);      
    gtag('event', 'page_view', {
        'page_title': `LFM simulator`,
        'content_group': `LFM module`,
        'page_location': `${window.location.href}`
    });
});

$("#close-instructions").click(function (e) {
    e.preventDefault();
    $("#instructions-modal").toggleClass("totally-hidden", true);
});

$("#close-conf-txt").click(function (e) {
    e.preventDefault();
    $("#conf-txt-modal").toggleClass("totally-hidden", true);
});

$("#close-info-txt").click(function (e) {
    e.preventDefault();
    $("#info-txt-modal").toggleClass("totally-hidden", true);
});

$("#close-imaging").click(function (e) {
    e.preventDefault();
    $("#imaging-modal").toggleClass("totally-hidden", true);
    deactivate_sqr_btn("#imgsoft-btn");
    activate_sqr_btn("#imgsoft-btn");
});

$("#close-histogram").click(function (e) {
    e.preventDefault();
    $("#histogram-modal").toggleClass("totally-hidden", true);
});

$("#close-lut").click(function (e) {
    e.preventDefault();
    deactivate_sqr_btn("#lut-btn");
    $("#lut-modal").toggleClass("totally-hidden", true);
    activate_sqr_btn("#lut-btn");
});

$("#close-conf-scenarios").click(function (e) {
    e.preventDefault();
    $("#conf-scenarios div").toggleClass("current-control", false);
    $("#conf-scenarios-modal").toggleClass("totally-hidden", true);
    deactivate_sqr_btn("#activities-btn");
    activate_sqr_btn("#activities-btn");
});

$("#close-conf-svg").click(function (e) {
    e.preventDefault();
    $("#conf-svg-modal").toggleClass("totally-hidden", true);
    deactivate_sqr_btn("#lp-btn");
    activate_sqr_btn("#lp-btn");
});

$("#close-smlm-svg").click(function (e) {
    e.preventDefault();
    $("#smlm-svg-modal").toggleClass("totally-hidden", true);
    deactivate_sqr_btn("#smlm-lp-btn");
    activate_sqr_btn("#smlm-lp-btn");
});

$("#close-sted-svg").click(function (e) {
    e.preventDefault();
    $("#sted-svg-modal").toggleClass("totally-hidden", true);
    deactivate_sqr_btn("#sted-lp-btn");
    activate_sqr_btn("#sted-lp-btn");
});

$("#close-overlay10").click(function (e) {
    e.preventDefault();
    $("#overlay10-modal").toggleClass("totally-hidden", true);
});

$("#close-overlay40").click(function (e) {
    e.preventDefault();
    $("#overlay40-modal").toggleClass("totally-hidden", true);
});

$("#close-pinhole01").click(function (e) {
    e.preventDefault();
    $("#pinhole01-modal").toggleClass("totally-hidden", true);
});

$("#close-pinhole02").click(function (e) {
    e.preventDefault();
    $("#pinhole02-modal").toggleClass("totally-hidden", true);
});

$("#close-dwell").click(function (e) {
    e.preventDefault();
    $("#dwell-modal").toggleClass("totally-hidden", true);
});

$("#close-multich").click(function (e) {
    e.preventDefault();
    $("#multich-modal").toggleClass("totally-hidden", true);
    next_step();
});

$("#close-multich02").click(function (e) {
    e.preventDefault();
    $("#multich02-modal").toggleClass("totally-hidden", true);
    next_step();
});

$("#close-multich03").click(function (e) {
    e.preventDefault();
    $("#multich03-modal").toggleClass("totally-hidden", true);
    next_step();
});

$("#close-multich04").click(function (e) {
    e.preventDefault();
    $("#multich04-modal").toggleClass("totally-hidden", true);
});

$("#close-sted-compare").click(function (e) {
    e.preventDefault();
    $("#sted-compare-modal").toggleClass("totally-hidden", true);
    $(".sted-compare-zoom img").width(sted_compare_width);
    sted_compare_zoom = 1;
    next_step();
});

$("#close-sted-compare3").click(function (e) {
    e.preventDefault();
    $("#sted-compare3-modal").toggleClass("totally-hidden", true);
    $(".sted-compare-zoom img").width(sted_compare_width);
    sted_compare_zoom = 1;
    next_step();
});

$("#close-zstacks").click(function (e) {
    e.preventDefault();
    $("#zstacks-modal").toggleClass("totally-hidden", true);
});

$("#close-videoz").click(function (e) {
    e.preventDefault();
    $("#videoz-modal").toggleClass("totally-hidden", true);
    if (LFM_step_num < 120) next_step();
});

$("#close-planes").click(() => {
    $("#planes-modal").toggleClass("totally-hidden", true);
    $("#important-points-modal").toggleClass("totally-hidden", false);
});
$("#close-important-points").click(() => {
    $("#important-points-modal").toggleClass("totally-hidden", true);
    $("#instructions-modal").toggleClass("totally-hidden", false);
});
// =======================  END END  ==================== //


$("#save-multich-btn").click(() => {
    $("#multich-modal").toggleClass("totally-hidden", true);
    saveIMG('image from the LFM simulator - www.myscope.training.jpg', `#${mchannel_1_3.id}`);
    deactivate_sqr_btn("#save-multich-btn");
    activate_sqr_btn("#save-multich-btn");
    next_step();
});

// ======================= START DRGGABLE MODALS ======================== //
$("#instructions-modal").draggable();
$("#imaging-modal").draggable();
$("#histogram-modal").draggable();
$("#lut-modal").draggable();
$("#fluograph-modal").draggable();
$("#overlay10-modal").draggable();
$("#overlay40-modal").draggable();
$("#conf-scenarios-modal").draggable();
$("#conf-svg-modal").draggable();
$("#conf-txt-modal").draggable();
$("#pinhole01-modal").draggable();
$("#pinhole02-modal").draggable();
$("#dwell-modal").draggable();
$("#multich-modal").draggable();
$("#multich02-modal").draggable();
$("#multich03-modal").draggable();
$("#multich04-modal").draggable();
$("#canvasf-modal").draggable();
$("#zstacks-modal").draggable();
$("#videoz-modal").draggable();
$("#smlm-svg-modal").draggable();
$("#sted-svg-modal").draggable();
// ======================= END  ======================== //
// ======================= START ======================== //
const diapragm_pos_fn = (_x = diaphg_x, _y = diaphg_y, _scale = diaphg_scale) => {
    diaphragm.style.transform = `translate(${_x}px,${_y}px) scale(${_scale},${_scale})`;
    if (LFM_step_num <= 10) diaphragm_penta.style.transform = `translate(${_x}px,${_y}px) scale(${_scale},${_scale})`;
    diaphg_x = _x;
    diaphg_y = _y;
    diaphg_scale = _scale;
}
// ======================= END ======================== //
// ======================= START ======================== //
var incrementTimeout;
var speed = 500;
$('.spinn-btn').on('mousedown click mouseup mouseleave', e => {
    switch (e.type) {
        case "mousedown":
            spinnIt_fn(e.target.id, speed);
            break;
        case "mouseup":
            stopSpinning();
            if ((diaphg_x == 0 && diaphg_y == 0 && LFM_step_num == 9)) {
                deactivate_condenserPos();
                next_step();
            }

            let origin_x = white_ring_originX + rings_incrementX;
            let origin_y = white_ring_originY + rings_incrementY;
            let isNearOriginX = Math.abs(origin_x - (w_h / 2)) <= 0.5;
            let isNearOriginY = Math.abs(origin_y - (w_h / 2)) <= 0.5;
            if (([226, 237].includes(LFM_step_num)) && isNearOriginX && isNearOriginY) {
                $("#condenserleft-div").toggleClass("current-control", false);
                deactivate_condenserPos();
                next_step();
            }
            let w_radius = gray_ring_radius * 1.7;
            let rings_offset = Math.sqrt(Math.pow(rings_incrementX, 2) + Math.pow(rings_incrementY, 2));
            let radius_difference = (gray_ring_radius * 2) - w_radius;
            let isRingOut = ((rings_offset - radius_difference) - radius_difference) <= 1.5;
            // console.log(`isRingOut = ${((rings_offset - radius_difference)-radius_difference)}`);
            if (([259, 272].includes(LFM_step_num)) && isRingOut) {
                $("#condenserleft-div").toggleClass("current-control", false);
                deactivate_condenserPos();
                next_step();
            }
            break;
        default:
            stopSpinning();
    }

});
// Increment function //

function spinnIt_fn(spin_id, speed) {
    if (LFM_step_num == 9) {
        switch (spin_id) {
            case "cond-pos-x-down":
                if (diaphg_x > (-145)) diaphg_x -= 5;
                if (diaphg_y > (-145)) diaphg_y -= 5;
                break;
            case "cond-pos-x-up":
                if (diaphg_x < 145) diaphg_x += 5;
                if (diaphg_y < 145) diaphg_y += 5;
                break;
            case "cond-pos-y-down":
                if (diaphg_x > (-145)) diaphg_x -= 5;
                if (diaphg_y < 145) diaphg_y += 5;
                break;
            case "cond-pos-y-up":
                if (diaphg_x < 145) diaphg_x += 5;
                if (diaphg_y > (-145)) diaphg_y -= 5;
                break;
        }
        diapragm_pos_fn();
    }
    if ([226, 237, 259, 272].includes(LFM_step_num)) {
        let maxDistance = phase_lineW / 4 + 1;
        if ([259, 272].includes(LFM_step_num)) maxDistance = gray_ring_radius;
        switch (spin_id) {
            case "cond-pos-x-down":
                let tentative_x_down = rings_incrementX - 0.5;
                let tentative_y_down = rings_incrementY - 0.5;
                if (Math.sqrt(Math.pow(tentative_x_down, 2) + Math.pow(rings_incrementY, 2)) <= maxDistance) {
                    rings_incrementX = tentative_x_down;
                    rings_incrementY = tentative_y_down;
                }
                break;
            case "cond-pos-x-up":
                let tentative_x_up = rings_incrementX + 0.5;
                let tentative_y_up = rings_incrementY + 0.5;
                if (Math.sqrt(Math.pow(tentative_x_up, 2) + Math.pow(rings_incrementY, 2)) <= maxDistance) {
                    rings_incrementX = tentative_x_up;
                    rings_incrementY = tentative_y_up;
                }
                break;
            case "cond-pos-y-down":
                let tentative_down_x = rings_incrementX - 0.5;
                let tentative_down_y = rings_incrementY + 0.5;
                if (Math.sqrt(Math.pow(rings_incrementX, 2) + Math.pow(tentative_down_y, 2)) <= maxDistance) {
                    rings_incrementX = tentative_down_x;
                    rings_incrementY = tentative_down_y;
                }
                break;
            case "cond-pos-y-up":
                let tentative_up_x = rings_incrementX + 0.5;
                let tentative_up_y = rings_incrementY - 0.5;
                if (Math.sqrt(Math.pow(rings_incrementX, 2) + Math.pow(tentative_up_y, 2)) <= maxDistance) {
                    rings_incrementX = tentative_up_x;
                    rings_incrementY = tentative_up_y;
                }
                break;
        }

        let rounded_x = (Math.round(rings_incrementX * 10) / 10).toFixed(1);
        let rounded_y = (Math.round(rings_incrementY * 10) / 10).toFixed(1);
        rings_incrementX = parseFloat(rounded_x);
        rings_incrementY = parseFloat(rounded_y);

        phase_rings(rings_incrementX, rings_incrementY);
    }
    incrementTimeout = setTimeout(() => {
        spinnIt_fn(spin_id, speed * 0.8);
    }, speed);
}

function stopSpinning() {
    clearTimeout(incrementTimeout);
}

// =======================  END END  ==================== //
// ======================= START REMOVE EYEPIECE ======================== //
const remove_eyepiece = () => {
    deactivate_sqr_btn("#eyepiece-btn");
    $("#eyepiece-btn").prop('value', "on");
    gsap.to("#eyepiece-on", {
        duration: 0.5,
        ease: "power2.in",
        scale: 1.1,
        opacity: 0,
        onComplete: eyepieceRemoved
    });
}

function eyepieceRemoved() {
    $("#bf_set01_5").removeClass("bf-visible");
    $("#bf-noeyepiece").removeClass("bf-invisible");
    $("#bf-noeyepiece").addClass("bf-visible");
    next_step();
}
// =======
const replace_eyepiece = () => {
    $("#eyepiece-btn").css("cursor", "not-allowed");
    diapragm_pos_fn(-5, -5, 13.0);
    $("#bf-noeyepiece").addClass("bf-invisible");
    $("#bf-noeyepiece").removeClass("bf-visible");
    $("#bf-wh-balance").removeClass("bf-invisible");
    $("#bf-wh-balance").addClass("bf-visible");
    gsap.to("#eyepiece-on", {
        duration: 1,
        ease: "power2.out",
        scale: 1,
        opacity: 1,
        onComplete: next_step
    });
    deactivate_sqr_btn("#eyepiece-btn", "#eyepiece-label");
}

// ======================= END ======================== //
// ======================= START ======================== //

function set_microimgs_fun(arr_pos, prepend_lenght, visible_id) {
    $("#bf-microimgs img").not("#bf-microimgs img:nth-last-child(1) ,#bf-microimgs img:nth-last-child(2)").detach();
    for (let i = prepend_lenght; i >= 0; i--) {
        $(sprites[arr_pos][i]).prependTo("#bf-microimgs");
        $(sprites[arr_pos][i]).toggleClass("bf-visible", false);
    }
    $("#bf-microimgs img").removeAttr("style");
    $(visible_id).addClass("bf-visible");
}

function set_histogram_fun(arr_pos, prepend_lenght, visible_id) {
    $("#lut-imgs img").not("#lut-imgs img:nth-last-child(1)").detach();
    for (let i = prepend_lenght; i >= 0; i--) {
        $(sprites[arr_pos][i]).prependTo("#lut-imgs");
        $(sprites[arr_pos][i]).toggleClass("bf-visible", false);
    }
    $("#lut-imgs img").removeAttr("style");
    $(visible_id).addClass("bf-visible");
    let str_src = $(visible_id).attr('src');
    $("#lut-imgs img:nth-last-child(1)").attr("src", str_src);
}
// ======================= END ======================== //
// ======================= START ======================== //
const color_lighpaths_fn = () => {
    switch (rgb_filter) {
        case "RFP":
            $("#main-lens").css("fill", "#4BFF00");
            $("#light-path-filtered").css("stroke", "#33AF00");
            $(".light-path-emerge").css("stroke", "#FC0603");
            break;
        case "GFP":
            $("#main-lens").css("fill", "#0687D2");
            $("#light-path-filtered").css("stroke", "#0687D2");
            $(".light-path-emerge").css("stroke", "#04D20B");
            break;
        case "DAPI":
            $("#main-lens").css("fill", "#C04AFF");
            $("#light-path-filtered").css("stroke", "#C04AFF");
            $(".light-path-emerge").css("stroke", "#0100FE");
            break;
        default:
            // code block
    }
}
// ======================= END ======================== //
// ======================= START ======================== //
const end_rgb_filters_fn = () => {
    color_lighpaths_fn();
    $("#imaging-modal").toggleClass("totally-hidden", true);
    $("#lut-modal").toggleClass("totally-hidden", true);
    deactivate_sqr_btn("#imgsoft-btn");
}

// ======================= END ======================== //
// ======================= START ======================== //
const green_filter10x_fn = () => {
    rgb_filter = "GFP";
    end_rgb_filters_fn();
    rgb_sprite10x = 18;
    rgb_sprite10x_lut = 22;
    set_microimgs_fun(rgb_sprite10x, 12, "#" + rgb_filter + "_10x_6");
    set_histogram_fun(rgb_sprite10x_lut, 12, "#" + rgb_filter + "_10x_lut_6");
    $("#exposure").slider("value", 5);
    LFM_step_num = 28;
    deactivate_sqr_btn("#lut-btn");
    deactivate_sqr_btn("#bf-capture-btn");
    activate_sqr_btn("#imgsoft-btn");
    $("#imgsoft-btn").click();
    //    next_step();
}
// ======================= END ======================== //
// ======================= START ======================== //
const blue_filter10x_fn = () => {
    rgb_filter = "DAPI";
    end_rgb_filters_fn();
    rgb_sprite10x = 19;
    rgb_sprite10x_lut = 23;
    set_microimgs_fun(rgb_sprite10x, 12, "#" + rgb_filter + "_10x_6");
    set_histogram_fun(rgb_sprite10x_lut, 12, "#" + rgb_filter + "_10x_lut_6");
    $("#exposure").slider("value", 5);
    LFM_step_num = 28;
    deactivate_sqr_btn("#lut-btn");
    deactivate_sqr_btn("#bf-capture-btn");
    activate_sqr_btn("#imgsoft-btn");
    $("#imgsoft-btn").click();
    //    next_step();
}
// ======================= END ======================== //
// ======================= START ======================== //
const overlay10x_fn = () => {
    end_rgb_filters_fn();
    $("#overlay10-modal").toggleClass("totally-hidden", false);
    deactivate_sqr_btn("#overlay10-btns-div .btn");
    activate_sqr_btn("#overlay10-btns-div .btn");
    $("#overlay10-blind div div").toggleClass("not-visible", true);
    activate_sqr_btn("#40x-btn");
    next_step();
}

// ======================= END ======================== //
// ======================= START ======================== //
const green_filter40x_fn = () => {
    rgb_filter = "GFP";
    end_rgb_filters_fn();
    rgb_sprite40x = 20;
    rgb_sprite40x_lut = 24;
    set_microimgs_fun(rgb_sprite40x, 10, "#" + rgb_filter + "_40x_2");
    set_histogram_fun(rgb_sprite40x_lut, 10, "#" + rgb_filter + "_40x_lut_2");
    $("#exposure").slider("value", 1);
    LFM_step_num = 33;
    deactivate_sqr_btn("#lut-btn");
    deactivate_sqr_btn("#bf-capture-btn");
    activate_sqr_btn("#imgsoft-btn");
    $("#imgsoft-btn").click();
    //    next_step();
}
// ======================= END ======================== //
// ======================= START ======================== //
const red_filter40x_fn = () => {
    rgb_filter = "RFP";
    end_rgb_filters_fn();
    rgb_sprite40x = 8;
    rgb_sprite40x_lut = 9;
    set_microimgs_fun(rgb_sprite40x, 10, "#" + rgb_filter + "_40x_2");
    set_histogram_fun(rgb_sprite40x_lut, 10, "#" + rgb_filter + "_40x_lut_2");
    $("#exposure").slider("value", 1);
    LFM_step_num = 33;
    deactivate_sqr_btn("#lut-btn");
    deactivate_sqr_btn("#bf-capture-btn");
    activate_sqr_btn("#imgsoft-btn");
    $("#imgsoft-btn").click();
    //    next_step();
}
// ======================= END ======================== //
// ======================= START ======================== //
const overlay40x_fn = () => {
    end_rgb_filters_fn();
    $("#overlay40-modal").toggleClass("totally-hidden", false);
    deactivate_sqr_btn("#overlay40-btns-div .btn");
    activate_sqr_btn("#overlay40-btns-div .btn");
    $("#overlay40-blind div div").toggleClass("not-visible", true);
    next_step();
}

// ======================= END ======================== //
// ======================= START ======================== //
const draw_single = (context = ctx_l, micrograph = displayed_img) => {
    context.drawImage(micrograph, 0, 0, micrograph.width, micrograph.height, 0, 0, w_h, w_h);
}
// ======================= END ======================== //
// ======================= START ======================== //

const raster_it = (single_scan = false, raster_scan = true, context = ctx_l) => {
    let _sheight = scroll_equation(tvCounter, 0, w_h, 0, displayed_img.height);
    rasterEffect = requestAnimationFrame(() => raster_it(single_scan, raster_scan, context));
    if (tvCounter < w_h + (fRate * 2)) {
        if (raster_scan) {
            context.drawImage(displayed_img, 0, 0, displayed_img.width, _sheight, 0, 0, w_h, tvCounter);
        } else {
            context.drawImage(displayed_img, 0, 0, displayed_img.width, displayed_img.height, 0, 0, w_h, w_h);
        }
        context.putImageData(idata, 0, 0, 0, tvCounter, w_h, 5);
        tvCounter += fRate;
    } else {
        if (single_scan) {
            cancelAnimationFrame(rasterEffect);
            if (LFM_step_num !== 103 || LFM_step_num !== 107) deactivate_round_btn("#capture-btn");
            $("#capture-btn").toggleClass("btn-disabled", false);
            $("#conf-txt-modal").toggleClass("totally-hidden", true);
            $("#single-light-path .light-path").css('opacity', '0');
            switch (LFM_step_num) {
                case 52:
                    saveIMG('image from the LFM simulator - www.myscope.training.jpg', `#${displayed_img.id}`);
                    $("#activities-btn").trigger("click");
                    $("#modal-instructions-txt").html("Well done! <br>You have captured a confocal image. <br>When ready, continue to the Objective Lens activity where you will switch to a 40x objective.");
                    $("#conf-scenarios div:nth-of-type(3)").toggleClass("current-control", true);
                    break;
                case 65:
                    saveIMG('image from the LFM simulator - www.myscope.training.jpg', `#${displayed_img.id}`);
                    $("#activities-btn").trigger("click");
                    $("#modal-instructions-txt").html("Well done! <br>You have taken a confocal image. <br>When ready, continue to the Confocal Pinhole activity.");
                    $("#conf-scenarios div:nth-of-type(4)").toggleClass("current-control", true);
                    break;
                case 69:
                    draw_single(ctx_r, sprites[34][0]);
                    $("#label-r").html("PINHOLE = 1.0 AU");
                    saveIMG('image from the LFM simulator - www.myscope.training.jpg', `#${displayed_img.id}`);
                    next_step();
                    break;
                case 71:
                    draw_single(ctx_r, sprites[34][1]);
                    $("#label-r").html("PINHOLE = OPEN");
                    saveIMG('image from the LFM simulator - www.myscope.training.jpg', `#${displayed_img.id}`);
                    $("#pinhole01-modal").toggleClass("totally-hidden", false);
                    next_step();
                    break;
                case 74:
                    draw_single(ctx_r, sprites[34][2]);
                    $("#label-r").html("PINHOLE = 0.5 AU");
                    saveIMG('image from the LFM simulator - www.myscope.training.jpg', `#${displayed_img.id}`);
                    next_step();
                    break;
                case 77:
                case 82:
                case 86:
                case 165:
                case 170:
                case 173:
                case 178:
                case 189:
                case 194:
                case 195:
                case 192:
                    saveIMG('image from the LFM simulator - www.myscope.training.jpg', `#${displayed_img.id}`);
                    next_step();
                    break;
                case 187:
                    saveIMG('image from the LFM simulator - www.myscope.training.jpg', `#${displayed_img.id}`);
                    deactivate_round_btn("#sted-capture-btn");
                    activate_round_btn("#sted-capture-btn", false);
                    $("#sted-autoscale-btn").prop('disabled', false);
                    $("#sted-autoscale-btn").css("cursor", "pointer");
                    break;
                case 201:
                    saveIMG('image from the LFM simulator - www.myscope.training.jpg', `#${displayed_img.id}`);
                    deactivate_round_btn("#sted-capture-btn");
                    next_step();
                    break;
                case 203:
                    saveIMG('image from the LFM simulator - www.myscope.training.jpg', `#${displayed_img.id}`);
                    $("#sted-capture-btn").prop('disabled', false);
                    $("#sted-capture-btn").prop('value', "off");
                    $("#sted-capture-btn").toggleClass("controls-btn-active", false);
                    break;
                case 92:
                    saveIMG('image from the LFM simulator - www.myscope.training.jpg', `#${displayed_img.id}`);
                    break;
                case 101:
                    $("#simultaneous-light-path .light-path").css('opacity', '0');
                    $('#multich-div img').attr('src', mchannel_1_3.src);
                    $("#multich-modal").toggleClass("totally-hidden", false);
                    $("#save-multich-btn").toggleClass("current-control", true);
                    saveIMG('image from the LFM simulator ch3 - www.myscope.training.jpg', `#${displayed_img.id}`);
                    saveIMG('image from the LFM simulator ch4 - www.myscope.training.jpg', `#${displayed_img_r.id}`);
                    if (rasterEffect_r != undefined) cancelAnimationFrame(rasterEffect_r);
                    $("#modal-instructions-txt").html("Note that the image does not have a distinctive separation of the blue and red channel. This effect looks purple due to blue and red pixels in the same position. What do you think is causing this?");
                    break;
                case 103:
                    saveIMG('image from the LFM simulator ch3 - www.myscope.training.jpg', `#${displayed_img.id}`);
                    tvCounter = 2;
                    ch4_lightpath_fn();
                    raster_it_r(true, true);
                    $("#conf-txt-modal").toggleClass("totally-hidden", false);
                    break;
                case 106:
                    tvCounter = 2;
                    ch3_lightpath_fn();
                    raster_it_r(true, true);
                    break;
                case 107:
                    saveIMG('image from the LFM simulator ch2 - www.myscope.training.jpg', `#${displayed_img.id}`);
                    tvCounter = 2;
                    ch3_lightpath_fn();
                    raster_it_r(true, true);
                    $("#conf-txt-modal").toggleClass("totally-hidden", false);
                    break;
            }
            $('#transparent-div').toggleClass('totally-hidden', true);
            $("#sted-light-path .light-path").css('opacity', '0');
            $("#capture-sted-lightpath").css('opacity', '0');
            tvCounter = 2;
            return
        }
        tvCounter = 2;
    }

}
// ======================= END ======================== //
// ======================= START ======================== //

const raster_it_r = (single_scan = false, raster_scan = true) => {
    let _sheight = scroll_equation(tvCounter, 0, w_h, 0, displayed_img_r.height);
    rasterEffect_r = requestAnimationFrame(() => raster_it_r(single_scan, raster_scan));
    if (tvCounter < w_h + (fRate * 2)) {
        if (raster_scan) {
            ctx_r.drawImage(displayed_img_r, 0, 0, displayed_img_r.width, _sheight, 0, 0, w_h, tvCounter);
        } else {
            ctx_r.drawImage(displayed_img_r, 0, 0, displayed_img_r.width, displayed_img_r.height, 0, 0, w_h, w_h);
        }
        ctx_r.putImageData(idata, 0, 0, 0, tvCounter, w_h, 5);
        tvCounter += fRate;
    } else {
        if (single_scan) {
            cancelAnimationFrame(rasterEffect_r);
            if (LFM_step_num !== 107) deactivate_round_btn("#capture-btn");
            $("#capture-btn").toggleClass("btn-disabled", false);
            $("#conf-txt-modal").toggleClass("totally-hidden", true);
            $("#single-light-path .light-path").css('opacity', '0');
            switch (LFM_step_num) {
                case 103:
                    $("#capture-btn").toggleClass("btn-disabled", false);
                    saveIMG('image from the LFM simulator ch4 - www.myscope.training.jpg', `#${displayed_img_r.id}`);
                    $("#modal-instructions-txt").html("Click <a class='instruction-link current-control' onclick='multch_overlay_fn()'>HERE</a> to see the overlay.");
                    $('#multich02-div img').attr('src', mchannel_1_6.src);
                    break;
                case 106:
                    tvCounter = 2;
                    ch4_lightpath_fn();
                    raster_it_f(true, true);
                    break;
                case 107:
                    saveIMG('image from the LFM simulator ch3 - www.myscope.training.jpg', `#${displayed_img_r.id}`);
                    tvCounter = 2;
                    ch4_lightpath_fn();
                    raster_it_f(true, true);
                    $("#conf-txt-modal").toggleClass("totally-hidden", false);
                    break;
            }
            tvCounter = 2;
            return
        }
        tvCounter = 2;
    }

}
// ======================= END ======================== //
// ======================= START ======================== //

const raster_it_f = (single_scan = false, raster_scan = true) => {
    let _sheight = scroll_equation(tvCounter, 0, w_h, 0, displayed_img_f.height);
    rasterEffect_f = requestAnimationFrame(() => raster_it_f(single_scan, raster_scan));
    if (tvCounter < w_h + (fRate * 2)) {
        if (raster_scan) {
            ctx_f.drawImage(displayed_img_f, 0, 0, displayed_img_f.width, _sheight, 0, 0, w_h, tvCounter);
        } else {
            ctx_f.drawImage(displayed_img_f, 0, 0, displayed_img_f.width, displayed_img_f.height, 0, 0, w_h, w_h);
        }
        ctx_f.putImageData(idata, 0, 0, 0, tvCounter, w_h, 5);
        tvCounter += fRate;
    } else {
        if (single_scan) {
            cancelAnimationFrame(rasterEffect_f);
            deactivate_round_btn("#capture-btn");
            $("#capture-btn").toggleClass("btn-disabled", false);
            $("#conf-txt-modal").toggleClass("totally-hidden", true);
            $("#single-light-path .light-path").css('opacity', '0');
            switch (LFM_step_num) {
                case 106:
                    tvCounter = 2;
                    ch2_lightpath_fn();
                    raster_it(true, true);
                    break;
                case 107:
                    $("#capture-btn").toggleClass("btn-disabled", false);
                    saveIMG('image from the LFM simulator ch4 - www.myscope.training.jpg', `#${displayed_img_f.id}`);
                    $("#modal-instructions-txt").html("Click <a class='instruction-link current-control' onclick='multch_lastoverlay_fn()'>HERE</a> to see the overlay.");
                    $('#multich04-div img').attr('src', mchannel_1_8.src);
                    break;
            }
            tvCounter = 2;
            return
        }
        tvCounter = 2;
    }

}
// ======================= END ======================== //
// ======================= START ======================== //

const raster_zoom = (single_scan = false) => {
    if (rasterEffect != undefined) cancelAnimationFrame(rasterEffect);
    let zoom_val = $("#zoom").slider("value");
    let zoom_w_h = scroll_equation(zoom_val, 0, 4, displayed_img.width, displayed_img.width / 3);
    let zoom_sxy = scroll_equation(zoom_val, 0, 4, 0, displayed_img.width / 3);
    let h_cropped = scroll_equation(tvCounter, 0, w_h, 0, zoom_w_h);
    rasterZoomEffect = requestAnimationFrame(() => raster_zoom(single_scan));
    if (tvCounter < w_h + fRate) {
        ctx_l.drawImage(displayed_img, zoom_sxy, zoom_sxy, zoom_w_h, h_cropped, 0, 0, w_h, tvCounter);
        ctx_l.putImageData(idata, 0, 0, 0, tvCounter, w_h, 5);
        tvCounter += fRate;
    } else {
        if (single_scan) {
            cancelAnimationFrame(rasterZoomEffect);
            switch (LFM_step_num) {
                case 92:
                    deactivate_round_btn("#capture-btn");
                    $("#capture-btn").toggleClass("btn-disabled", false);
                    saveCANVAS(canvas_l, 'image from the LFM simulator - www.myscope.training.jpg');
                    $("#conf-txt-modal").toggleClass("totally-hidden", true);
                    $("#single-light-path .light-path").css('opacity', '0');
                    break;
            }
            tvCounter = 2;
            return
        }
        tvCounter = 2;
    }
}
// ======================= END ======================== //
// ======================= START ======================== //
const draw_single_zoom = (context = ctx_l, micrograph = displayed_img) => {
    let zoom_w_h = scroll_equation(zoom_val, 0, 4, micrograph.width, micrograph.width / 3);
    let zoom_sxy = scroll_equation(zoom_val, 0, 4, 0, micrograph.width / 3);
    context.drawImage(micrograph, zoom_sxy, zoom_sxy, zoom_w_h, zoom_w_h, 0, 0, w_h, w_h);
}
// ======================= END ======================== //
// ======================= START ======================== //
const raster_z_l = (current_arr = 38, current_spr = 0, top_spr = 200) => {
    let _sheight = scroll_equation(tvCounter, 0, w_h, 0, displayed_img.height);
    _displayed_img_l = sprites[current_arr][current_spr];
    rasterEffect = requestAnimationFrame(() => raster_z_l(current_arr, current_spr, top_spr));
    if (tvCounter < w_h + (fRate * 2)) {
        ctx_l.drawImage(_displayed_img_l, 0, 0, displayed_img.width, _sheight, 0, 0, w_h, tvCounter);
        ctx_l.putImageData(idata, 0, 0, 0, tvCounter, w_h, 5);
        tvCounter += fRate;
    } else {
        cancelAnimationFrame(rasterEffect);
        deactivate_round_btn("#capture-btn");
        $("#capture-btn").toggleClass("btn-disabled", false);
        current_spr++;
        tvCounter = 2;
        if (current_spr <= top_spr) {
            switch (LFM_step_num) {
                case 113:
                    raster_z_l(38, current_spr);
                    break;
                case 116:
                    raster_z_l(39, current_spr, 25);
                    break;
                case 120:
                    raster_z_l(40, current_spr, 25);
                    break;
            }
        } else {
            switch (LFM_step_num) {
                case 113:
                case 116:
                    $("#single-light-path .light-path").css('opacity', '0');
                    $("#conf-txt-modal").toggleClass("totally-hidden", true);
                    cancelAnimationFrame(rasterEffect);
                    next_step();
                    break;
                case 120:
                    raster_z_r(39, 0, 25);
                    ch3_lightpath_fn();
                    cancelAnimationFrame(rasterEffect);
                    break;
            }
            return
        }
    }
}
// ======================= END ======================== //
// ======================= START ======================== //

const raster_z_r = (current_arr = 39, current_spr = 0, top_spr = 30) => {
    _displayed_img_r = sprites[current_arr][current_spr];
    let _sheight = scroll_equation(tvCounter, 0, w_h, 0, _displayed_img_r.height);
    rasterEffect_r = requestAnimationFrame(() => raster_z_r(current_arr, current_spr, top_spr));
    if (tvCounter < w_h + (fRate * 2)) {
        ctx_r.drawImage(_displayed_img_r, 0, 0, _displayed_img_r.width, _sheight, 0, 0, w_h, tvCounter);
        ctx_r.putImageData(idata, 0, 0, 0, tvCounter, w_h, 5);
        tvCounter += fRate;
    } else {
        cancelAnimationFrame(rasterEffect_r);
        deactivate_round_btn("#capture-btn");
        $("#capture-btn").toggleClass("btn-disabled", false);
        current_spr++;
        tvCounter = 2;
        if (current_spr <= top_spr) {
            switch (LFM_step_num) {
                case 120:
                    raster_z_r(39, current_spr, 25);
                    break;
            }

        } else {
            switch (LFM_step_num) {
                case 120:
                    cancelAnimationFrame(rasterEffect_r);
                    raster_z_f(41, 0);
                    ch4_lightpath_fn();
                    break;
            }
            return
        }
    }
}
// ======================= END ======================== //
// ======================= START ======================== //
const raster_z_f = (current_arr = 41, current_spr = 0, top_spr = 25) => {
    let _sheight = scroll_equation(tvCounter, 0, w_h, 0, displayed_img_f.height);
    _displayed_img_f = sprites[current_arr][current_spr];
    rasterEffect_f = requestAnimationFrame(() => raster_z_f(current_arr, current_spr));
    if (tvCounter < w_h + (fRate * 2)) {
        ctx_f.drawImage(_displayed_img_f, 0, 0, displayed_img_f.width, _sheight, 0, 0, w_h, tvCounter);
        ctx_f.putImageData(idata, 0, 0, 0, tvCounter, w_h, 5);
        tvCounter += fRate;
    } else {
        cancelAnimationFrame(rasterEffect_f);
        deactivate_round_btn("#capture-btn");
        $("#capture-btn").toggleClass("btn-disabled", false);
        current_spr++;
        tvCounter = 2;
        if (current_spr <= top_spr) {
            raster_z_f(41, current_spr);

        } else {
            $("#conf-txt-modal").toggleClass("totally-hidden", true);
            cancelAnimationFrame(rasterEffect_f);
            next_step();
            return
        }
    }
}
// ======================= END ======================== //
// ======================= START ======================== //
const pinhole_1AU_fn = () => {
    switch (LFM_step_num) {
        case 43:
            $("#ost-txt").html("6.87&#181;m");
            next_step();
            break;
        case 76:
            $("#ost-txt").html("1.45&#181;m");
            displayed_img = sprites[35][0];
            next_step();
            break;
    }
}

// ======================= END ======================== //
// ======================= START ======================== //
const pinhole_open_fn = () => {
    if (LFM_step_num == 70) {
        $("#ost-txt").html("8.43&#181;m");
        displayed_img = sprites[34][1];
        tvCounter = 2;
        next_step();
    }
}
// ======================= START ======================== //
const pinhole_closed_fn = () => {
    if (LFM_step_num == 73) {
        $("#ost-txt").html("1.12&#181;m");
        displayed_img = sprites[34][2];
        tvCounter = 2;
        next_step();
    }
}

// ======================= END ======================== //
// ======================= START ======================== //
const pixel_dwell_2sec_fn = () => {
    switch (LFM_step_num) {
        case 78:
            next_step();
            break;
    }
}
// ======================= END ======================== //
// ======================= START ======================== //
const pixel_dwell_12sec_fn = () => {
    switch (LFM_step_num) {
        case 83:
            next_step();
            break;
    }
}
// ======================= END ======================== //
// ======================= START ======================== //
const pixel_dwell_4sec_fn = () => {
    switch (LFM_step_num) {
        case 88:
            next_step();
            break;
    }
}
// ======================= END ======================== //
// ======================= START ======================== //
const image_128_fn = () => {
    fRate = 96;
    switch (LFM_step_num) {
        case 92:
            displayed_img = sprites[36][2];
            parrays_fn(fRate);
            save_w_h = 128;
            break;
    }
}

// ======================= END ======================== //
// ======================= START ======================== //
const image_256_fn = () => {
    fRate = 24;
    switch (LFM_step_num) {
        case 92:
            displayed_img = sprites[36][3];
            parrays_fn(fRate);
            save_w_h = 256;
            break;
    }
}

// ======================= END ======================== //
// ======================= START ======================== //
const image_512_fn = () => {
    fRate = 6;
    $("#fps-txt").html((fRate / 12).toFixed(3));
    switch (LFM_step_num) {
        case 44:
        case 56:
        case 93:
            next_step();
            break;
        case 66:
            displayed_img = sprites[26][3];
            deactivate_dd("#image-size");
            activate_round_btn("#live-btn");
            break;
        case 92:
            displayed_img = sprites[36][4];
            parrays_fn(fRate);
            save_w_h = 512;
            break;
    }
}

// ======================= END ======================== //
// ======================= START ======================== //
const image_1024_fn = () => {
    fRate = 1.5;
    $("#fps-txt").html((fRate / 12).toFixed(3));
    switch (LFM_step_num) {
        case 52:
            displayed_img = sprites[26][2];
            activate_round_btn("#capture-btn");
            deactivate_dd("#image-size");
            break;
        case 65:
            displayed_img = sprites[26][4];
            deactivate_dd("#image-size");
            activate_round_btn("#capture-btn");
            break;
        case 90:
            displayed_img = sprites[36][1];
            deactivate_dd("#image-size");
            next_step();
            break;
        case 92:
            displayed_img = sprites[36][5];
            parrays_fn(fRate);
            save_w_h = 1024;
            break;
    }
}

// ======================= END ======================== //
// ======================= START ======================== //
const image_2048_fn = () => {
    fRate = 0.375;
    switch (LFM_step_num) {
        case 92:
            displayed_img = sprites[36][6];
            parrays_fn(fRate);
            save_w_h = 2048;
            break;
    }
}

// ======================= END ======================== //
// ======================= START ======================== //
const parrays_fn = (_fRate) => {
    $("a").toggleClass("current-control", false);
    $("#image-size-button").toggleClass("current-control", false);
    $("#zoom").toggleClass("current-slider", false);
    $("#single-light-path .light-path").css('opacity', '0');
    $("#conf-txt-modal").toggleClass("totally-hidden", true);
    parrays_bool = false;
    if (rasterEffect != undefined) cancelAnimationFrame(rasterEffect);
    if (rasterZoomEffect != undefined) cancelAnimationFrame(rasterZoomEffect);
    deactivate_round_btn("#live-btn");
    fRate = _fRate;
    $("#fps-txt").html((fRate / 12).toFixed(3));
    deactivate_round_btn("#capture-btn");
    $("#capture-btn").toggleClass("btn-disabled", false);
    activate_round_btn("#live-btn");
    $("#zoom").slider("enable");
}

// ======================= END ======================== //
// ======================= START ======================== //

function sted_compare_fn() {
    $("#sted-compare-modal").toggleClass("totally-hidden", false);
};
// ======================= END ======================== //
// ======================= START ======================== //

function sted_compare3_fn() {
    $("#sted-compare3-modal").toggleClass("totally-hidden", false);
};
// ======================= END ======================== //
// ======================= START ======================== //
const LUT_underover_fn = () => {
    switch (LFM_step_num) {
        case 46:
            if (rasterEffect != undefined) cancelAnimationFrame(rasterEffect);
            displayed_img = sprites[27][2];
            tvCounter = 2;
            raster_it();
            next_step();
            break;
        case 59:
            displayed_img = sprites[31][5];
            next_step();
            break;
        case 67:
            tvCounter = 2;
            displayed_img = sprites[34][0];
            next_step();
            break;
        case 79:
            tvCounter = 2;
            draw_single(ctx_l, sprites[35][1]);
            displayed_img = sprites[35][2];
            next_step();
            break;
        case 87:
            draw_single(ctx_l, dwell_1_5);
            $('#dwell-l img').attr('src', dwell_1_5.src);
            $('#dwell-m img').attr('src', dwell_1_3.src);
            $('#dwell-r img').attr('src', dwell_1_2.src);
            $("#dwell-modal").toggleClass("totally-hidden", false);
            break;
    }
}

// ======================= END ======================== //
// ======================= START ======================== //
const LUT_default_fn = () => {
    switch (LFM_step_num) {
        case 50:
            displayed_img = sprites[26][1];
            next_step();
            break;
        case 63:
            displayed_img = sprites[26][3];
            next_step();
            break;
        case 75:
            deactivate_dd("#look-up");
            $('#pinhole02-l img').attr('src', pinhole_1_4.src);
            $('#pinhole02-m img').attr('src', pinhole_1_5.src);
            $('#pinhole02-r img').attr('src', pinhole_1_6.src);
            $("#pinhole02-modal").toggleClass("totally-hidden", false);
            $("#label-r").html("");
            $("#modal-instructions-txt").html("Congratulations! <br>You have completed the Pinhole exercise. <br>When ready, proceed to the Pixel Dwell exercise to see the effect of different scan speeds.");
            ctx_r.clearRect(0, 0, w_h, w_h);
            $("#activities-btn").trigger("click");
            $("#conf-scenarios div:nth-of-type(5)").toggleClass("current-control", true);
            break;
        case 87:
            draw_single(ctx_l, dwell_1_6);
            $('#dwell-l img').attr('src', dwell_1_6.src);
            $('#dwell-m img').attr('src', dwell_1_4.src);
            $('#dwell-r img').attr('src', dwell_1_1.src);
            $("#dwell-modal").toggleClass("totally-hidden", false);
            $("#activities-btn").trigger("click");
            $("#conf-scenarios div:nth-of-type(6)").toggleClass("current-control", true);
            $("#look-up-button").toggleClass("current-control", false);
            break;
    }
}

// ======================= END ======================== //
// ======================= START ======================== //
const objective_40x075_fn = () => {
    if (LFM_step_num == 55) {
        $("#ost-txt").html("1.45&#181;m");
        next_step();
    }
}

// ======================= END ======================== //
// ======================= START ======================== //
const step_size_optimal_fn = () => {
    if (LFM_step_num == 111) {
        $("#zstacks-modal").toggleClass("totally-hidden", false);
        next_step();
    }
}
const step_size_5_fn = () => {
    if (LFM_step_num == 115) {
        next_step();
    }
}

// ======================= END ======================== //
// ======================= START ======================== //
const scan_mode_sim_fn = () => {
    switch (LFM_step_num) {
        case 94:
            LFM_step_num = 95;
            next_step();
            break;
    }
}

const scan_mode_seq_fn = () => {
    switch (LFM_step_num) {
        case 102:
            displayed_img = sprites[37][3];
            displayed_img_r = sprites[37][4];
            ctx_l.clearRect(0, 0, w_h, w_h);
            ctx_r.clearRect(0, 0, w_h, w_h);
            next_step();
            break;
    }
}
// ======================= END ======================== //
// ======================= START ======================== //
function dic_phase_filterCanvas(brightF, blurF) {
    let imageData = dic_phase_ctx.getImageData(0, 0, w_h, w_h);

    brightF(imageData);
    blurF(imageData);

    dic_phase_ctx.putImageData(imageData, 0, 0);
}

dic_data_brightness = function (delta) {
    return function (pixels) {
        var data = pixels.data;
        for (var i = 0; i < data.length; i += 4) {
            data[i] += delta; // red
            data[i + 1] += delta; // green
            data[i + 2] += delta; // blue
        }
        return pixels;
    };
};
// ======================= END ======================== //
// ======================= START ======================== //
const modes_set_img_filters = (ui_Bvalue = modes_bright_val, ui_Fvalue = dic_phase_focus_val) => {
    modes_bright_val = ui_Bvalue;
//    console.log(`modes_bright_val= ${modes_bright_val} --- slider= ${$("#bf-lintensity").slider("value")}` );
    ui_Bvalue -= dic_true_bright;
    let dic_bright_v = parseFloat((scroll_equation(ui_Bvalue, 0, 100 - dic_true_bright, 0, dic_max_bright)).toFixed(2));
    // $("#bf-lintensity-label").html(dic_bright_v);
    let dic_total_bright_val = dic_bright_v + popup_exposure_bright_val;

    dic_phase_focus_val = ui_Fvalue;
    ui_Fvalue -= dic_true_focus;
    ui_Fvalue = Math.abs(ui_Fvalue);
    let dic_focus_v = parseFloat((scroll_equation(ui_Fvalue, 0, 100 - dic_true_focus, 0, dic_max_pxblur)).toFixed(2));
    // $("#bf-focus1-label").html(dic_focus_v);
    draw_single(dic_phase_ctx, current_dic);
    // console.log(`dic_total_bright_val=${dic_total_bright_val} --- dic_focus_v=${dic_focus_v}`);
    dic_phase_filterCanvas(dic_data_brightness(dic_total_bright_val), blurImage(dic_focus_v));
}
// ======================= END ======================== //
// ======================= START ======================== //
const multch_overlay_fn = () => {
    $("#multich02-modal").toggleClass("totally-hidden", false);
    $("a").toggleClass("current-control", false);
}

const multch_lastoverlay_fn = () => {
    $("#activities-btn").trigger("click");
    $("#multich04-modal").toggleClass("totally-hidden", false);
    $("#modal-instructions-txt").html("Congratulations! <br>You have completed this activity. Continue to the 3D &Z-stacks activity");
    $("#conf-scenarios div:nth-of-type(8)").toggleClass("current-control", true);
}
// ======================= END ======================== //
// ======================= START ======================== //
const multch_compare_fn = () => {
    $("#multich03-modal").toggleClass("totally-hidden", false);
    $("a").toggleClass("current-control", false);
}
// ======================= END ======================== //
// ======================= START ======================== //
const instruction91a_fn = () => {
    $("#modal-instructions-txt").html(instruction_step_91a);
    $("#activities-btn").trigger("click");
    $("#conf-scenarios div:nth-of-type(7)").toggleClass("current-control", true);
    $("#image-size-button").toggleClass("current-control", false);
    $("#zoom").toggleClass("current-slider", false);
}
// ======================= END ======================== //
// ======================= START ======================== //
const ch2_lightpath_fn = () => {
    $("#single-light-path .light-path").css('opacity', '1');
    $("#single-light-path-in").css('stroke', '#3366FF'); //blue
    $("#single-light-path-out").css('stroke', '#13AE00'); //green
}
// ======================= END ======================== //
// ======================= START ======================== //
const ch3_lightpath_fn = () => {
    $("#single-light-path .light-path").css('opacity', '1');
    $("#single-light-path-in").css('stroke', '#13AE00'); //green
    $("#single-light-path-out").css('stroke', '#FF0404'); //red
}
// ======================= END ======================== //
// ======================= START ======================== //
const ch4_lightpath_fn = () => {
    $("#single-light-path .light-path").css('opacity', '1');
    $("#single-light-path-in").css('stroke', '#FF0404'); //red
    $("#single-light-path-out").css('stroke', '#BD3131'); //dark red
}
// ======================= END ======================== //
// ======================= START ======================== //
const close_all_modals = () => {
    $("#dwell-modal").toggleClass("totally-hidden", true);
    $("#multich-modal").toggleClass("totally-hidden", true);
    $("#multich02-modal").toggleClass("totally-hidden", true);
    $("#multich03-modal").toggleClass("totally-hidden", true);
    $("#multich04-modal").toggleClass("totally-hidden", true);
    $("#canvasf-modal").toggleClass("totally-hidden", true);
    $("#pinhole01-modal").toggleClass("totally-hidden", true);
    $("#pinhole02-modal").toggleClass("totally-hidden", true);
    $("#fluograph-modal").toggleClass("totally-hidden", true);
    $("#imaging-modal").toggleClass("totally-hidden", true);
    $("#lut-modal").toggleClass("totally-hidden", true);
    $("#histogram-modal").toggleClass("totally-hidden", true);
    $("#instructions-modal").toggleClass("totally-hidden", true);
    $("#overlay10-modal").toggleClass("totally-hidden", true);
    $("#overlay40-modal").toggleClass("totally-hidden", true);
    $("#close-conf-svg").trigger("click");
    $("#close-sted-svg").trigger("click");
    $("#close-smlm-svg").trigger("click");
    $("#planes-modal").toggleClass("totally-hidden", true);
    $("#important-points-modal").toggleClass("totally-hidden", true);
    $("#zstacks-modal").toggleClass("totally-hidden", true);
    $("#videoz-modal").toggleClass("totally-hidden", true);
    $("#conf-txt-modal").toggleClass("totally-hidden", true);
    $("#videoz-modal").toggleClass("totally-hidden", true);
}
// ======================= END ======================== //
// ======================= START ======================== //
var reset_smlm = () => {
    $("#close-conf-smlm").trigger("click");
    $("#smlm-light-path .light-path").css('opacity', '0');
    smlm_size_bol = false;
    smlm_exposure_bol = false;
    smlm_data_ch1[0].swidth = 512;
    smlm_data_ch1[0].sheight = 512;

    $("#channel-1-checkbox").prop('checked', false);
    $("#channel-1-checkbox").prop('disabled', true);
    $("#smlm .current-slider").toggleClass("current-slider", false);
    $("#smlm .current-control").toggleClass("current-control", false);


    deactivate_round_btn("#smlm .lfm-btn");
    reset_slider("#smlm .slider", 0);
    deactivate_slider("#smlm .slider");

    $("#smlm span .ui-selectmenu-text").html("");
    $("#smlm #smlm-imgsize-button .ui-selectmenu-text").html("512x512");
    $("#smlm #smlm-frames-button .ui-selectmenu-text").html("");
    $("#smlm #smlm-dataset-button .ui-selectmenu-text").html("");
    $("#smlm-exposure").val("2");
    reset_dd("#smlm-exposure", 2, 0);
    reset_dd("#smlm-objective", 7);
    reset_dd("#smlm-frames", 3);
    reset_dd("#smlm-dataset", 1);
    deactivate_dd("#smlm-objective");
    deactivate_dd("#smlm-exposure");
    deactivate_dd("#smlm-imgsize");
    deactivate_dd("#smlm-frames");
    deactivate_dd("#smlm-dataset");
    deactivate_dd("#smlm-display");

    $("#smlm-exposure").selectmenu("option", "position", {
        my: "left bottom",
        at: "left top"
    });

    $("#smlm-imgsize").selectmenu("option", "position", {
        my: "left bottom",
        at: "left top"
    });
    $("#smlm-display").selectmenu("option", "position", {
        my: "left bottom",
        at: "left top"
    });
    $('#actlaser-checkbox').css('cursor', 'not-allowed');
    $("#actlaser-checkbox").prop('checked', false);
    $("#actlaser-checkbox").prop('disabled', true);
    $("#smlm-act-laser-txt").toggleClass("label-disabled", true);
    $(".laser-stats").toggleClass("totally-hidden", true);
    $("#inside-smlm-channel4 .stats").toggleClass("stats-disabled", true);
    $('#drift-checkbox').css('cursor', 'not-allowed');
    $("#drift-checkbox").prop('checked', false);
    $("#drift-checkbox").prop('disabled', true);
    $("#smlm-drift p").toggleClass("label-disabled", true);
}
// ======================= END ======================== //
// ======================= START ======================== //
var reset_confocal = () => {
    tvCounter = 2;
    fRate = 6;
    save_w_h = 1024;
    $("#simultaneous-light-path .light-path").css('opacity', '0');
    $("#single-light-path .light-path").css('opacity', '0');
    $("#fps-txt").html((fRate / 12).toFixed(3));
    $(".monitor-label").html("");
    $("#zoom-val").text("");
    $("#zoom-val").toggleClass("label-disabled", true);
    deactivate_slider("#zoom");
    parrays_bool = false;
    displayed_img = undefined;
    $("#live-btn").css("cursor", "");
    if (rasterEffect != undefined) cancelAnimationFrame(rasterEffect);
    if (rasterEffect_r != undefined) cancelAnimationFrame(rasterEffect_r);
    if (rasterEffect_f != undefined) cancelAnimationFrame(rasterEffect_f);
    if (rasterZoomEffect != undefined) cancelAnimationFrame(rasterZoomEffect);
    ctx_l.clearRect(0, 0, w_h, w_h);
    ctx_r.clearRect(0, 0, w_h, w_h);
    ctx_f.clearRect(0, 0, w_h, w_h);
    reset_slider("#confocal .slider");
    $("#zpos-div p").toggleClass("label-disabled", true);
    $("#zpinhole-title").toggleClass("pinhole-title-disabled", true);
    $("#zoom").slider("value", 0);
    $("#zpos").slider("disable");
    $("#zpos").slider("option", "max", 99);
    reset_slider("#zpos", 50);
    totally_deactivate_channel("channel-2");
    totally_deactivate_channel("channel-3");
    totally_deactivate_channel("channel-4");
    $("#channel-3-checkbox").css("cursor", "not-allowed");
    deactivate_round_btn("#confocal .lfm-btn");
    reset_dd("#confocal select");
    deactivate_dd("#confocal select");
    reset_dd("#scan-mode");
    reset_dd("#objective", 2, 2);
    deactivate_dd("#scan-mode");
    $("#controls-right label").toggleClass("label-disabled", true);
    $("#channel-2-checkbox").prop('checked', false);
    $("#channel-2-checkbox").prop('disabled', true);
    $("#channel-3-checkbox").prop('checked', false);
    $("#channel-3-checkbox").prop('disabled', true);
    $("#channel-4-checkbox").prop('checked', false);
    $("#channel-4-checkbox").prop('disabled', true);
    $('#channel-2-checkbox').css('cursor', '');
    $('#channel-3-checkbox').css('cursor', '');
    $('#channel-4-checkbox').css('cursor', '');
    deactivate_sqr_btn("#bottomz-btn");
    $("#bottomz-label").css('opacity', '1');
    $("#bottomz-label").toggleClass("label-disabled", true);
    deactivate_sqr_btn("#topz-btn");
    $("#topz-label").css('opacity', '1');
    $("#topz-label").toggleClass("label-disabled", true);
    reset_dd("#step-size");
    deactivate_dd("#step-size");
    $("#range .stats-value .stat-title").css('opacity', '0');
    $("#range").toggleClass("stats-disabled", true);
    $("#ost").toggleClass("label-disabled", true);
    $("span").toggleClass("current-control", false);
    $("button").toggleClass("current-control", false);
    $("div").toggleClass("current-control", false);
    $("div").toggleClass("current-slider", false);
    $("#pinhole-size").selectmenu("option", "position", {
        my: "left bottom",
        at: "left top"
    });
    $("#step-size").selectmenu("option", "position", {
        my: "left bottom",
        at: "left top"
    });
}

// ======================= END ======================== //
// ======================= START ======================== //
var reset_sted = () => {
    tvCounter = 2;
    fRate = 6;
    if (rasterEffect != undefined) cancelAnimationFrame(rasterEffect);
    sted_ctx_l.clearRect(0, 0, w_h, w_h);
    reset_dd("#sted-objective", 7);
    deactivate_dd("#sted-objective");
    reset_dd("#sted-image-size", 2);
    deactivate_dd("#sted-image-size");
    reset_dd("#sted-pixel-dwell", 2);
    deactivate_dd("#sted-pixel-dwell");
    $("#sted-channel-1-checkbox").prop("checked", false);
    $("#sted-channel-1-checkbox").prop('disabled', true);
    $('#sted-channel-1-checkbox').css('cursor', 'not-allowed');
    $("#sted-channel-1").toggleClass("disabled-channel", true);
    $("#sted-channel-1-laser").slider("value", 0);
    deactivate_slider("#sted-channel-1-laser");
    $("#sted-laser").slider("value", 0);
    deactivate_slider("#sted-laser");
    deactivate_round_btn("#sted-live-btn");
    deactivate_round_btn("#sted-capture-btn");
    deactivate_round_btn("#sted-autoscale-btn");
    deactivate_round_btn("#sted-deconvolution-btn");
    reset_dd("#sted-l-accumulation", 2, 1);
    $("#sted-l-accumulation-button .ui-selectmenu-text").html("1x");
    $("#sted-laser-div").toggleClass("disabled-channel", true);
    reset_dd("#sted-look-up", 2, 1);
    deactivate_dd("#sted-look-up");
    deactivate_dd("#sted-l-accumulation");

    $("#sted-zoom-val").toggleClass("label-disabled", true);
    $("#pixel-size-div").toggleClass("div-disabled", true);

    $("#conf-scenarios-modal").toggleClass("totally-hidden", true);
    $("#sted-pinhole-size").selectmenu("option", "position", {
        my: "left bottom",
        at: "left top"
    });
    $("#sted-l-accumulation").selectmenu("option", "position", {
        my: "left bottom",
        at: "left top"
    });
    $("span").toggleClass("current-control", false);
    $("button").toggleClass("current-control", false);
    $("div").toggleClass("current-control", false);
    $("div").toggleClass("current-slider", false);
    $("#sted-zoom").slider("value", 0);
    $("#pixel-size-txt").html("120 nm");
    stedExc = NaN;
    stedLaser = 0;
    autoscale_bool = 0;
    LUT_bool = 0;
    Laccum_bool = NaN;
    temp_Laccum_bool = 0;
    temp_stedExc = 1;
    temp_stedLaser = 3;
    compareL_191 = undefined;
    compareR_191 = undefined;
    compareL_196 = undefined;
    compareR_196 = undefined;
    compareL_201 = undefined;
    compareR_201 = undefined;
    sted_compare_zoom = 1;
    $("#sted-compare-txt-l").html("CONFOCAL");
    $("#sted-compare-txt-r").html("STED");
    activate_sqr_btn("#capture-sted-lightpath");
    $("#capture-sted-lightpath").toggleClass("current-control", false);
    $("#capture-sted-lightpath").css('opacity', '0');
}

// ======================= END ======================== //
// ======================= START ======================== //
var bf_labels = () => {
    $("#bf-insert-label1").html("PHASE");
    $("#bf-insert-label2").html("DIC FILTER");
    $("#bf-insert-label3").html("POLARISER/ANALYSER");
    $("#bf-insert-label4").html("DARKFIELD RING");
    $("#10x-btn").html("10X");
    $("#40x-btn").html("40X");
    $("#bf-moveslide-label").html("MOVE SLIDE");
    $("#cond-pos-label").html("CONDENSER POSITIONING");
    $("#bf-cfocus-label").html("CONDENSER FOCUS");
    $("#eyepiece-btn").html("REMOVE");
}
// ======================= END ======================== //
// ======================= START ======================== //
var reset_dic = () => {
    $("#bf-insert-label1").html("DIC 10");
    $("#bf-insert-label2").html("DIC 40");
    $("#bf-insert-label3").html("POLARISER/ANALYSER");
    $("#bf-insert-label4").html("DIC PRISM");
    $("#10x-btn").html("10X DIC");
    $("#40x-btn").html("40X DIC");
    $("#bf-moveslide-label").html("POLARISER ROTATION");
    $("#imaging-btn").trigger("click");

    dic_true_bright = 37;
    modes_bright_val = 25;
    modes_storaged_bright_val = {};
    $("#bf-lintensity").slider("value", modes_bright_val);

    popup_exposure_bright_val = 0;
    $("#exposure-to").html("50ms");
    $("#exposure").slider("option", "max", dic_max_exposure * 2);
    $("#exposure").slider("value", dic_max_exposure);

    dic_true_focus = 63;
    dic_phase_focus_val = 52;
    $("#bf-focus1").slider("option", "max", 100);
    $("#bf-focus1").slider("value", dic_phase_focus_val);

    $("#bf-moveslide").slider("value", 27);
    $(".current-slider").toggleClass("current-slider", false);
    $(".current-control").toggleClass("current-control", false);
    $("#bf-moveslide-ranges").toggleClass("totally-hidden", false);
    dic_rotation1 = [];
}
// ======================= END ======================== //
// ======================= START ======================== //
var reset_phase = () => {
    rings_incrementX = 0;
    rings_incrementY = 0;
    phase_ring_in_focus = 55;

    $("#bf-insert-label1").html("Ph 1");
    $("#bf-insert-label2").html("Ph 2");
    $("#bf-insert-label3").html("Ph 3");
    $("#bf-insert-label4").html("Ph TELESCOPE");
    $("#10x-btn").html("10X PHASE");
    $("#40x-btn").html("40X PHASE");
    $("#bf-moveslide-label").html("PHASE PLATE");
    $("#cond-pos-label").html("PHASE TELESCOPE ADJUSTMENT");
    $("#bf-cfocus-label").html("PHASE TELESCOPE FOCUS");
    $("#imaging-btn").trigger("click");

    dic_true_bright = 37;
    modes_bright_val = 25;
    modes_storaged_bright_val = {};
    $("#bf-lintensity").slider("value", modes_bright_val);

    popup_exposure_bright_val = 0;
    $("#exposure-to").html("50ms");
    $("#exposure").slider("option", "max", dic_max_exposure * 2);
    $("#exposure").slider("value", dic_max_exposure);

    dic_true_focus = 63;
    dic_phase_focus_val = 52;
    $("#bf-focus1").slider("option", "max", 100);
    $("#bf-focus1").slider("value", dic_phase_focus_val);

    $(".current-slider").toggleClass("current-slider", false);
    $(".current-control").toggleClass("current-control", false);
}
// ======================= END ======================== //
// ======================= START ======================== //
var restart_polar = () => {
    reset_all_bf();
    reset_polar();
    LFM_step_num = 241;
    close_all_modals();
    next_step();
}
// ======================= END ======================== //
// ======================= START ======================== //
var reset_polar = () => {
    $("#bf-moveslide-label").html("POLARISER");
    $("#imaging-btn").trigger("click");

    dic_true_bright = 53;
    modes_bright_val = 20;
    modes_storaged_bright_val = {};
    $("#bf-lintensity").slider("value", modes_bright_val);

    popup_exposure_bright_val = 0;
    $("#exposure-to").html("50ms");
    $("#exposure").slider("option", "max", dic_max_exposure * 2);
    $("#exposure").slider("value", dic_max_exposure);

    dic_true_focus = 45;
    dic_phase_focus_val = 10;
    $("#bf-focus1").slider("option", "max", 100);
    $("#bf-focus1").slider("value", dic_phase_focus_val);

    $("#bf-moveslide").slider("value", 0);

    $(".current-slider").toggleClass("current-slider", false);
    $(".current-control").toggleClass("current-control", false);
    $("#bf-moveslide-range1").html("0&#176;");
    $("#bf-moveslide-range2").html("");
    $("#bf-moveslide-range3").html("90&#176;");
    $("#bf-moveslide-ranges").toggleClass("totally-hidden", false);
    $("#bf-moveslide").slider("option", "max", 100);
}
// ======================= END ======================== //
// ======================= START ======================== //
var reset_dark = () => {
    rings_incrementX = 0;
    rings_incrementY = 0;
    phase_ring_in_focus = 55;

    $("#bf-insert-label1").html("Ph 1");
    $("#bf-insert-label2").html("Ph 2");
    $("#bf-insert-label3").html("Ph 3");
    $("#bf-insert-label4").html("Ph TELESCOPE");
    $("#10x-btn").html("10X");
    $("#40x-btn").html("40X");
    $("#bf-moveslide-label").html("PHASE PLATE");
    $("#cond-pos-label").html("PHASE TELESCOPE ADJUSTMENT");
    $("#bf-cfocus-label").html("PHASE TELESCOPE FOCUS");
    $("#imaging-btn").trigger("click");

    dic_true_bright = 50;
    modes_bright_val = 75;
    modes_storaged_bright_val = {};
    $("#bf-lintensity").slider("value", modes_bright_val);

    popup_exposure_bright_val = 0;
    $("#exposure-to").html("50ms");
    $("#exposure").slider("option", "max", dic_max_exposure * 2);
    $("#exposure").slider("value", dic_max_exposure);

    dic_true_focus = 35;
    dic_phase_focus_val = 50;
    $("#bf-focus1").slider("option", "max", 100);
    $("#bf-focus1").slider("value", dic_phase_focus_val);

    $(".current-slider").toggleClass("current-slider", false);
    $(".current-control").toggleClass("current-control", false);
}
// ======================= END ======================== //
// ======================= START ======================== //
const jumpto_objective = () => {
    $("#ost-txt").html("6.87&#181;m");
    displayed_img = sprites[26][2];
    draw_single();
    reset_slider("#laser3", 20);
    reset_slider("#gain3", 45);
    reset_slider("#offset3", 0);
    reset_dd("#look-up", 3, 3);
    reset_dd("#image-size", 2, 2);
    reset_dd("#pinhole-size", 4, 4);
    $("#channel-3-checkbox").prop('checked', true);
    $("#channel-3-checkbox").prop('disabled', false);
    $('#channel-3-checkbox').css('cursor', 'not-allowed');
    activate_channel("channel-3");
    $("#channel-3 .ui-slider-vertical").slider("disable");
    if (rasterEffect != undefined) cancelAnimationFrame(rasterEffect);
    if (rasterEffect_r != undefined) cancelAnimationFrame(rasterEffect_r);
    if (rasterEffect_f != undefined) cancelAnimationFrame(rasterEffect_f);
    if (rasterZoomEffect != undefined) cancelAnimationFrame(rasterZoomEffect);
    deactivate_round_btn("#confocal .lfm-btn");
    $("#fps-txt").html("0.125");
}

// ======================= END ======================== //
// ======================= START ======================== //
const jumpto_pinhole = () => {
    $("#ost-txt").html("1.45&#181;m");
    displayed_img = sprites[26][4];
    draw_single();
    reset_slider("#laser3", 20);
    reset_slider("#gain3", 45);
    reset_slider("#offset3", 0);
    reset_slider("#zpos", 57);
    reset_dd("#look-up", 3, 3);
    reset_dd("#image-size", 2, 2);
    reset_dd("#pinhole-size", 4, 4);
    reset_dd("#objective", 4, 4);
    $("#channel-3-checkbox").prop('checked', true);
    $("#channel-3-checkbox").prop('disabled', false);
    $('#channel-3-checkbox').css('cursor', 'not-allowed');
    activate_channel("channel-3");
    $("#channel-3 .ui-slider-vertical").slider("disable");
    $("#planes-modal").toggleClass("totally-hidden", false);
    deactivate_round_btn("#confocal .lfm-btn");
    if (rasterEffect != undefined) cancelAnimationFrame(rasterEffect);
    if (rasterEffect_r != undefined) cancelAnimationFrame(rasterEffect_r);
    if (rasterEffect_f != undefined) cancelAnimationFrame(rasterEffect_f);
    if (rasterZoomEffect != undefined) cancelAnimationFrame(rasterZoomEffect);
    $("#fps-txt").html("0.125");
    $("#ost").toggleClass("label-disabled", false);
}

// ======================= END ======================== //
// ======================= START ======================== //
const jumpto_dwell = () => {
    deactivate_sqr_btn("#modal-back-btn");
    $("#ost-txt").html("1.12&#181;m");
    displayed_img = sprites[34][3];
    draw_single();
    reset_dd("#look-up", 2, 3);
    reset_dd("#objective", 4, 4);
    reset_slider("#laser3", 20);
    reset_slider("#gain3", 45);
    reset_slider("#offset3", 0);
    reset_slider("#zpos", 57);
    reset_dd("#image-size", 3, 3);
    $("#channel-3-checkbox").prop('checked', true);
    $("#channel-3-checkbox").prop('disabled', false);
    $('#channel-3-checkbox').css('cursor', 'not-allowed');
    activate_channel("channel-3");
    $("#channel-3 .ui-slider-vertical").slider("disable");
    deactivate_round_btn("#confocal .lfm-btn");
    if (rasterEffect != undefined) cancelAnimationFrame(rasterEffect);
    if (rasterEffect_r != undefined) cancelAnimationFrame(rasterEffect_r);
    if (rasterEffect_f != undefined) cancelAnimationFrame(rasterEffect_f);
    if (rasterZoomEffect != undefined) cancelAnimationFrame(rasterZoomEffect);
    deactivate_dd("#image-size");
    reset_dd("#pinhole-size", 4, 1);
}

// ======================= END ======================== //
// ======================= START ======================== //
const jumpto_parrays = () => {
    $("#ost-txt").html("1.45&#181;m");
    deactivate_sqr_btn("#modal-back-btn");
    displayed_img = sprites[35][5];
    draw_single();
    reset_dd("#look-up", 3, 3);
    deactivate_dd("#look-up");
    $("#dwell-modal").toggleClass("totally-hidden", true);
    reset_dd("#objective", 4, 4);
    reset_slider("#laser3", 20);
    reset_slider("#gain3", 45);
    reset_slider("#offset3", 0);
    reset_slider("#zpos", 57);
    reset_dd("#image-size", 3, 3);
    reset_dd("#pinhole-size", 4, 4);
    $("#channel-3-checkbox").prop('checked', true);
    $("#channel-3-checkbox").prop('disabled', false);
    $('#channel-3-checkbox').css('cursor', 'not-allowed');
    activate_channel("channel-3");
    $("#channel-3 .ui-slider-vertical").slider("disable");
    deactivate_round_btn("#confocal .lfm-btn");
    deactivate_dd("#image-size");
    if (rasterEffect != undefined) cancelAnimationFrame(rasterEffect);
    if (rasterEffect_r != undefined) cancelAnimationFrame(rasterEffect_r);
    if (rasterEffect_f != undefined) cancelAnimationFrame(rasterEffect_f);
    if (rasterZoomEffect != undefined) cancelAnimationFrame(rasterZoomEffect);
    fRate = 6;
}

// ======================= END ======================== //
// ======================= START ======================== //
const jumpto_multichannel = () => {
    $("#ost-txt").html("1.45&#181;m");
    deactivate_sqr_btn("#modal-back-btn");
    displayed_img = sprites[36][5];
    draw_single();
    reset_dd("#look-up", 3, 3);
    reset_dd("#objective", 4, 4);
    reset_slider("#laser3", 20);
    reset_slider("#gain3", 45);
    reset_slider("#offset3", 0);
    reset_slider("#zpos", 57);
    reset_dd("#image-size", 2, 2);
    reset_dd("#pinhole-size", 4, 4);
    reset_dd("#pixel-dwell", 2, 2);
    $("#channel-3-checkbox").prop('checked', true);
    $("#channel-3-checkbox").prop('disabled', false);
    $('#channel-3-checkbox').css('cursor', 'not-allowed');
    activate_channel("channel-3");
    $("#channel-3 .ui-slider-vertical").slider("disable");
    save_w_h = 1024;
    $("#zoom").slider("value", 0);
    deactivate_slider("#zoom");
    if (rasterEffect != undefined) cancelAnimationFrame(rasterEffect);
    if (rasterEffect_r != undefined) cancelAnimationFrame(rasterEffect_r);
    if (rasterEffect_f != undefined) cancelAnimationFrame(rasterEffect_f);
    if (rasterZoomEffect != undefined) cancelAnimationFrame(rasterZoomEffect);
    deactivate_round_btn("#confocal .lfm-btn");
}

// ======================= END ======================== //
// ======================= START ======================== //
const jumpto_zstack = () => {
    $("#ost-txt").html("1.63&#181;m");
    deactivate_sqr_btn("#modal-back-btn");
    deactivate_round_btn("#confocal .lfm-btn");
    reset_dd("#look-up", 3, 3);
    reset_dd("#objective", 4, 4);
    reset_dd("#scan-mode", 2, 2);
    reset_dd("#image-size", 3, 3);
    reset_dd("#pinhole-size", 4, 4);
    reset_dd("#pixel-dwell", 2, 2);
    reset_slider("#laser2", 20);
    reset_slider("#gain2", 45);
    reset_slider("#offset2", 0);
    reset_slider("#laser3", 20);
    reset_slider("#gain3", 45);
    reset_slider("#offset3", 0);
    reset_slider("#laser4", 20);
    reset_slider("#gain4", 45);
    reset_slider("#offset4", 0);
    $("#channel-2-checkbox").prop('checked', true);
    $("#channel-2-checkbox").prop('disabled', false);
    $('#channel-2-checkbox').css('cursor', '');
    activate_channel("channel-2");
    $("#channel-2 .ui-slider-vertical").slider("disable");
    $("#channel-3-checkbox").prop('checked', true);
    $("#channel-3-checkbox").prop('disabled', false);
    $('#channel-3-checkbox').css('cursor', 'not-allowed');
    activate_channel("channel-3");
    $("#channel-3 .ui-slider-vertical").slider("disable");
    $("#channel-4-checkbox").prop('checked', true);
    $("#channel-4-checkbox").prop('disabled', false);
    $('#channel-4-checkbox').css('cursor', '');
    activate_channel("channel-4");
    $("#channel-4 .ui-slider-vertical").slider("disable");
    $("#zpos").slider("option", "max", 209);
    reset_slider("#zpos", 114);
    $("#zoom").slider("value", 0);
    deactivate_slider("#zoom");
    if (rasterEffect != undefined) cancelAnimationFrame(rasterEffect);
    if (rasterEffect_r != undefined) cancelAnimationFrame(rasterEffect_r);
    if (rasterEffect_f != undefined) cancelAnimationFrame(rasterEffect_f);
    if (rasterZoomEffect != undefined) cancelAnimationFrame(rasterZoomEffect);
    $("#multich04-modal").toggleClass("totally-hidden", true);
    deactivate_round_btn("#confocal .lfm-btn");
    deactivate_dd("#scan-mode");
    deactivate_dd("#image-size");
    $("#ost").toggleClass("label-disabled", false);
}

// ======================= END ======================== //
// ======================= START ======================== //
const smlm_ch1_on = () => {
    totally_activate_channel('smlm-channel-1');
    $("#smlm-channel-1-div").toggleClass("current-control", false);
    activate_slider("#smlm-laser");
}
// ======================= END ======================== //
// ======================= START ======================== //
const sted_ch1_on = () => {
    $("#sted-channel-1").toggleClass("disabled-channel", false);
    $("#sted-channel-1 div#sted-channel-1-div").toggleClass("current-control", false);
    activate_slider("#sted-channel-1-laser");
}
// ======================= END ======================== //
// ======================= START ======================== //
const next_step_autoscale = () => {
    if (autoscale_bool == 0) {
        next_step();
    } else {
        $("#modal-instructions-txt").html("Ensure autoscale is off and click <a class='instruction-link current-control' onclick='next_step_autoscale()'>HERE</a> to continue.");
    }
}
// ======================= END ======================== //
// ======================= START ======================== //
const change_animation = (sp, numImg = 5, millsecs = 45) => {
    stop_imgSeqAnimation(0);
    smlm_data_ch1[0].sprite_arr = sprites[sp];
    imgSeqAnimation(false, 0, numImg, smlm_data_ch1, undefined, undefined, millsecs);
}
// ======================= END ======================== //
// ======================= START ======================== //
const smlm_imgsize = () => {
    if (smlm_size_bol) {
        next_step();
    } else {
        $("#modal-instructions-txt").html("End by selecting 256x256 pixels.<br>When ready click <a class='instruction-link current-controll' onclick='smlm_imgsize()'>HERE</a>");
    }
}
// ======================= END ======================== //
// ======================= START ======================== //
const smlm_exposure = () => {
    if (smlm_exposure_bol) {
        next_step();
    } else {
        $("#modal-instructions-txt").html("End by selecting 500 ms.<br>When ready click <a class='instruction-link current-controll' onclick='smlm_exposure()'>HERE</a>");
    }
}
// ======================= END ======================== //
// =========== COOKIES  ================== //
function setConsent() {
    var accept_cookies = localStorage.getItem('cookies');
    if (accept_cookies === "accept") {
        console.log("cookie accepted");
        consentGranted();
    }
}
$("#accept-cookies-btn").click(function (e) {
    e.preventDefault();
    localStorage.setItem("cookies", "accept");
    $('#cookies-modal').toggleClass('totally-hidden', true);
    setConsent();
});
$("#deny-cookies-btn").click(function (e) {
    e.preventDefault();
    localStorage.setItem("cookies", "deny");
    $('#cookies-modal').toggleClass('totally-hidden', true);
    setConsent();
});
// ======================= END END END COOKIES ================== //
// ======================= START ======================== //
var sted_compare_width; // = $(".sted-compare-zoom img").width();
var sted_compare_zoom = 1,
    sted_compare_diff = 0,
    sted_compare_min = 1,
    sted_compare_max = 10,
    sted_compare_frame,
    sted_compare_mouseXbefore,
    sted_compare_mouseYbefore,
    sted_compare_offsetBeforeDragX,
    sted_compare_offsetBeforeDragY,
    sted_compare_zoom_amount = 0,
    sted_compare_isDragging = false;

$("#sted-compare-zoom-in, #sted-compare3-zoom-in").click(function () {
    sted_compare_zoom_amount += 100;
    sted_compare_diff = sted_compare_zoom_amount;
    sted_compare_zoom += sted_compare_diff / 1000;
    if (sted_compare_zoom > sted_compare_max) {
        sted_compare_zoom = sted_compare_max;
    }
    $(".sted-compare-zoom img").width(sted_compare_width * sted_compare_zoom);
    sted_compare_zoom_amount = 0;
});

$("#sted-compare-zoom-out, #sted-compare3-zoom-out").click(function () {
    sted_compare_zoom_amount -= 100;
    sted_compare_diff = sted_compare_zoom_amount;
    sted_compare_zoom = sted_compare_zoom + sted_compare_diff / 1000;
    if (sted_compare_zoom < sted_compare_min) {
        sted_compare_zoom = sted_compare_min;
    }
    $(".sted-compare-zoom img").width(sted_compare_width * sted_compare_zoom);
    sted_compare_zoom_amount = 0;
});

$(".sted-compare-zoom")
    .mousedown(function (e) {
        $(window).mousemove(function () {
            sted_compare_isDragging = true;
            $(window).unbind("mousemove");
        });
        $(".sted-compare-zoom").css("cursor", "grabbing");
        sted_compare_mouseXbefore = e.pageX;
        sted_compare_mouseYbefore = e.pageY;
        sted_compare_offsetBeforeDragX = $(".sted-compare-zoom").scrollTop();
        sted_compare_offsetBeforeDragY = $(".sted-compare-zoom").scrollLeft();
    })
    .mouseup(function () {
        sted_compare_isDragging = false;
        $(window).unbind("mousemove");
        $(".sted-compare-zoom").css("cursor", "grab");
    })
    .mousemove(function (e) {
        if (sted_compare_isDragging) {
            var sted_compare_mouseXchange = sted_compare_mouseXbefore - e.pageX,
                sted_compare_mouseYchange = sted_compare_mouseYbefore - e.pageY;
            $(".sted-compare-zoom").scrollTop(
                sted_compare_offsetBeforeDragX + sted_compare_mouseYchange
            );
            $(".sted-compare-zoom").scrollLeft(
                sted_compare_offsetBeforeDragY + sted_compare_mouseXchange
            );
        }
    });
// ======================= END ======================== //
// ======================= SITEMAP ================== //
var acc = document.getElementsByClassName("sitemap-section-title");
var i;

for (i = 0; i < acc.length; i++) {
    acc[i].addEventListener("click", function () {
        this.classList.toggle("active");
        var sitemap_section_list = this.nextElementSibling;
        if (sitemap_section_list.style.display === "block") {
            sitemap_section_list.style.display = "none";
        } else {
            sitemap_section_list.style.display = "block";
        }
    });
}
$("#close-sitemap").click(() => {
    $('#modal-sitemap').toggleClass('totally-hidden', true);
});
$("#myscope-logo").click(() => {
    $('#modal-sitemap').toggleClass('totally-hidden', false);
});
// ======================= END END END SITEMAP ================== //
// ======================= START ======================== //

function saveIMG(filename, href_id = "#bf-microimgs img.bf-visible") {
    /// create an "off-screen" anchor tag
    var lnk = document.createElement('a'),
        e;
    /// the key here is to set the download attribute of the a tag
    lnk.download = filename;
    /// convert canvastoPrint content to data-uri for link. When download
    /// attribute is set the content pointed to by link will be
    /// pushed as "download" in HTML5 capable browsers
    lnk.href = $(href_id).attr('src');;
    /// create a "fake" click-event to trigger the download
    if (document.createEvent) {
        e = new MouseEvent("click", {
            bubbles: true,
            cancelable: true,
            view: window,
            clientX: 0,
            clientY: 0,
            screenX: 0,
            screenY: 0,
            button: 0,
            relatedTarget: null
        });
        lnk.dispatchEvent(e);
    } else if (lnk.fireEvent) {
        lnk.fireEvent("onclick");
    }
}
// ======================= END ======================== //
// ======================= START ======================== // 
function rotate_dic_prism() {
    // Select the circles using their IDs
    var dic_circles = document.querySelectorAll('.dim-prism');
    const dim_prism_scales = [0.4, 0.3, 0.3, 0.4, 0.6, 1, 0.6];
    //const dim_prism_x = [54, 45.3, 29, 15, 10.2, 25.8, 48];
    const dim_prism_x = [58.2, 50.2, 33.9, 19.2, 13, 25.8, 50.8];
    //const dim_prism_y = [27, 35.7, 38, 33, 21, 11, 16];
    const dim_prism_y = [31.2, 40.6, 42.9, 37.2, 23.8, 11, 18.8];
    // Create a GSAP timeline
    const dic_tl = gsap.timeline({
        repeat: 0
    });
    dic_circles.forEach((circle, index) => {
        const originalCircle = index; // Use modulo operator for circular movement
        const nextCircle = (index + 1) % dic_circles.length; // Use modulo operator for circular movement
        dic_tl.to(circle, {
            x: dim_prism_x[nextCircle],
            y: dim_prism_y[nextCircle],
            scale: dim_prism_scales[nextCircle],
            duration: 1,
            onComplete: function () {
                // Reset the values to their original values
                gsap.to(circle, {
                    x: dim_prism_x[originalCircle],
                    y: dim_prism_y[originalCircle],
                    scale: dim_prism_scales[originalCircle],
                    duration: 0
                });
            }
        }, 0);
    });
}
// ======================= END ======================== //
// ======================= START ======================== // 
function insert_dic_polar() {
    let polariserX;
    let analyserX;
    LFM_step_num == 205 ? polariserX = -43 : polariserX = 58;
    LFM_step_num == 246 ? analyserX = 90 : analyserX = -75;

    gsap.to("#polariser", {
        x: polariserX,
        duration: 1
    });
    gsap.to("#analyser", {
        x: analyserX,
        duration: 1,
        onComplete: function () {
            $(".arrow-in").toggleClass("totally-hidden", false);
            if (LFM_step_num == 246) next_step();
        }
    });
    $(".arrow-out").fadeTo(300, 0);
    gsap.to(".arrow-in", {
        opacity: 1,
        duration: 0.3,
        delay: 0.8
    });
}

function extract_dic_polar() {
    gsap.to("#polariser", {
        x: 0,
        duration: 1
    });
    gsap.to("#analyser", {
        x: 0,
        duration: 1,
        onComplete: function () {
            $(".arrow-in").toggleClass("totally-hidden", true);
        }
    });
    $(".arrow-in").fadeTo(300, 0);
    gsap.to(".arrow-out", {
        opacity: 1,
        duration: 0.3,
        delay: 0.8
    });
}

function insert_dic_10() {
    gsap.to("#polariser10", {
        x: -65,
        duration: 1
    });
}

function extract_dic_10() {
    gsap.to("#polariser10", {
        x: 0,
        duration: 1
    });
}

function insert_dic_40() {
    gsap.to("#polariser40", {
        x: -65,
        duration: 1
    });
}

function extract_dic_40() {
    gsap.to("#polariser40", {
        x: 0,
        duration: 1
    });
}
// ======================= END ======================== //
// ======================= START ======================== //                
function phase_rings(x_add = rings_incrementX, y_add = rings_incrementY, phase_ring_blur = 25) {
    let rings_blur = phase_ring_blur;
    switch (LFM_step_num) {
        case 223:
        case 227:
        // case 256:
        // case 269:
            gray_ring_radius = 50.6;
            phase_lineW = 19.5;
            break;
        case 224:
            gray_ring_radius = 113.6;
            phase_lineW = 39;
            break;
        case 225:
            gray_ring_radius = 113.6;
            phase_lineW = 39;
            rings_blur -= phase_ring_in_focus;
            rings_blur = Math.abs(rings_blur);
            break;
        case 226:
            rings_blur = 0;
            gray_ring_radius = 113.6;
            phase_lineW = 39;
            break;
        case 234:
        case 238:
            gray_ring_radius = 36.2;
            phase_lineW = 15;
            break;
        case 235:
            gray_ring_radius = 92;
            phase_lineW = 32.5;
            break;
        case 237:
            rings_blur = 0;
            gray_ring_radius = 92;
            phase_lineW = 32.5;
            break;
        case 236:
            gray_ring_radius = 92;
            phase_lineW = 32.5;
            rings_blur -= phase_ring_in_focus;
            rings_blur = Math.abs(rings_blur);
            break;
        case 257:
        case 270:
            gray_ring_radius = 240;
            phase_lineW = 2;
            break;
        case 256:
        case 269:
            gray_ring_radius = 180; //BEFORE TELE
            phase_lineW = 2;
            break;
        case 258:
        case 271:
            gray_ring_radius = 240;
            phase_lineW = 2;
            rings_blur -= phase_ring_in_focus;
            rings_blur = Math.abs(rings_blur);
            break;
        case 259:
        case 272:
            rings_blur = 0;
            break;
        case 260:
        case 261:
            gray_ring_radius = 240;
            break;
    }

    let phase_rings_distance = phase_lineW / 4 + 1;
    // Calculate the coordinates of the point
    let white_x = w_h / 2 + (phase_rings_distance * phase_randomPercentage * Math.cos(phase_angleRad));
    let white_y = w_h / 2 + (phase_rings_distance * phase_randomPercentage * Math.sin(phase_angleRad));
    white_x = parseFloat((Math.round(white_x * 2) / 2).toFixed(1));
    white_y = parseFloat((Math.round(white_y * 2) / 2).toFixed(1));

    if ([226, 227, 237, 238, 259, 272].includes(LFM_step_num)) {
        white_x = w_h / 2;
        white_y = w_h / 2;
    }

    if ([256, 257, 258, 269, 270, 271].includes(LFM_step_num)) {
        white_x = w_h / 2 + (phase_randomPercentage * gray_ring_radius * Math.cos(phase_angleRad));
        white_y = w_h / 2 + (phase_randomPercentage * gray_ring_radius * Math.sin(phase_angleRad));
        white_x = parseFloat((Math.round(white_x * 2) / 2).toFixed(1));
        white_y = parseFloat((Math.round(white_y * 2) / 2).toFixed(1));
        // console.log(`phase_randomPercentage = ${phase_randomPercentage}         %%%%%%%%%%%%%%%%%%%%%%%%%`);
    }

    white_ring_originX = white_x;
    white_ring_originY = white_y;
    let origin_x = white_x + x_add;
    let origin_y = white_y + y_add;


    // console.log(`rings_incrementX = ${rings_incrementX} -- rings_incrementY = ${rings_incrementY}`);
    // console.log(`FROM phase_rings -- white_ring_originX = ${white_ring_originX} -- white_ring_originY = ${white_ring_originY}`);
    // console.log(`2- white_x = ${white_x} -- white_y = ${white_y}`);
    // console.log(`x_add = ${x_add} -- y_add = ${y_add}`);
    // console.log(`white_x + x_add = ${origin_x} -- white_y + y_add = ${origin_y}`);
    // console.log(`rings_x_offset=${white_ring_originX - (w_h/2)} --- rings_y_offset=${white_ring_originY - (w_h/2)} --- white_ring_originX=${white_ring_originX} --- white_ring_originY=${white_ring_originY}`);
    // console.log(`rings_blur = ${rings_blur}`);
    let white_radius = gray_ring_radius - 1;

    dic_phase_ctx.clearRect(0, 0, w_h, w_h);
    dic_phase_ctx.fillStyle = "##1e0a0a";
    dic_phase_ctx.fillRect(0, 0, w_h, w_h);
    dic_phase_ctx.lineWidth = phase_lineW;
    if (![256, 257, 258, 259, 260, 269, 270, 271, 272, 273].includes(LFM_step_num)) {
        dic_phase_ctx.strokeStyle = "dimgray";
        dic_phase_ctx.beginPath();
        dic_phase_ctx.arc(w_h / 2, w_h / 2, gray_ring_radius, 0, 2 * Math.PI);
        dic_phase_ctx.stroke();
        dic_phase_ctx.closePath();
        dic_phase_ctx.lineWidth = phase_lineW / 2;
    } else {
        // if (![256, 269].includes(LFM_step_num)) dic_phase_ctx.lineWidth = 40;
        // if (![256, 269].includes(LFM_step_num)) dic_phase_ctx.lineWidth = 40;
        dic_phase_ctx.lineWidth = 40;
        white_radius = gray_ring_radius * 1.7;
    }
//    console.log(`white_radius = ${white_radius} -- LFM_step_num = ${LFM_step_num} -- gray_ring_radius = ${gray_ring_radius}`);
    dic_phase_ctx.beginPath();
    dic_phase_ctx.strokeStyle = "white";
    // dic_phase_ctx.arc(origin_x, origin_y, gray_ring_radius - 1, 0, 2 * Math.PI);
    dic_phase_ctx.arc(origin_x, origin_y, white_radius, 0, 2 * Math.PI);
    // dic_phase_ctx.arc(origin_x, origin_y, gray_ring_radius * 1.7, 0, 2 * Math.PI);
    // dic_phase_ctx.arc(origin_x, origin_y, 22, 0, 2 * Math.PI);
    dic_phase_ctx.stroke();

    dic_phase_filterCanvas(dic_data_brightness(0), blurImage(rings_blur / 10));
}
// ======================= END =======================
// ======================= START ======================== //                
function saveCANVAS(canvastoPrint, filename) {
    let resizedCanvas = document.createElement("canvas");
    let resizedContext = resizedCanvas.getContext("2d");
    resizedCanvas.height = save_w_h;
    resizedCanvas.width = save_w_h;
    resizedContext.drawImage(canvastoPrint, 0, 0, save_w_h, save_w_h);

    /// create an "off-screen" anchor tag
    var lnk = document.createElement('a'),
        e;
    lnk.download = filename;
    lnk.href = resizedCanvas.toDataURL();
    /// create a "fake" click-event to trigger the download
    if (document.createEvent) {
        e = new MouseEvent("click", {
            bubbles: true,
            cancelable: true,
            view: window,
            clientX: 0,
            clientY: 0,
            screenX: 0,
            screenY: 0,
            button: 0,
            relatedTarget: null
        });
        lnk.dispatchEvent(e);
    } else if (lnk.fireEvent) {
        lnk.fireEvent("onclick");
    }
}
// ======================= END =======================
// ======================= END ======================== //
document.body.onkeyup = function (e) {
    // if (e.keyCode == 38) {
    //     $(".current-control").toggleClass("current-control", false);
    //     $(".current-slider").toggleClass("current-slider", false);
    //     next_step();
    // }
}
// ======================= END =======================
    // Function to check screen size and toggle class
    function toggleAlertOnPhoneSize() {
        if ($(window).width() <= 1023) { 
            $('#modal-resize').toggleClass("totally-hidden", false);
            $('#resize-window.modal-window').css('width', '80%');
        } else {
            $('#modal-resize').toggleClass("totally-hidden", true);
            $('#resize-window.modal-window').css('width', '50%');
        }
    }

    // Initial check when the document is ready
    toggleAlertOnPhoneSize();

    // Check on window resize
    $(window).resize(function() {
        toggleAlertOnPhoneSize();
    });

