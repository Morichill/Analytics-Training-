// ======================= START BACK ======================== //
const go_back = (_step = LFM_step_num) => {
    //    console.log("from go_back fn -- this is step" + _step);
    switch (_step) { //_step is the LFM_step_num where it will land when pressing back
        case 1:
            // deactivate_sqr_btn("#10x-btn");
            break;
        case 2:
            LFM_step_num = 1;
            // deactivate_sqr_btn("#10x-btn");
            break;
        case 3:
            deactivate_sqr_btn("#10x-btn");
            $(".bf-light-path").toggleClass("totally-hidden", true);
            break;
        case 4:
            reset_bf_focus();
            deactivate_sqr_btn("#10x-btn");
            break;
        case 5:
            reset_bf_focus();
            $("#bf-fdiaphragm").slider("value", 25);
            diaphg_fx.setAttribute("stdDeviation", 1.5);
            diapragm_pos_fn(90, -110, 10);
            deactivate_slider("#bf-fdiaphragm");
            break;
        case 6:
            $("#bf-fdiaphragm").slider("value", 25);
            $("#bf-cfocus").slider("value", 0);
            deactivate_slider("#bf-cfocus");
            diaphg_fx.setAttribute("stdDeviation", 1.5);
            diapragm_pos_fn(90, -110, 10);
            break;
        case 7:
            $("#condenserleft-div").toggleClass("current-control", false);
            deactivate_condenserPos();
            $("#bf-cfocus").slider("value", 0);
            diapragm_pos_fn(90, -110, 2);
            diaphg_fx.setAttribute("stdDeviation", 2.5);
            break;
        case 8:
            $("#bf-fdiaphragm").slider("value", 100);
            diapragm_pos_fn(90, -110, 2); //ACTIVATE AFTER TESTING
            //diapragm_pos_fn(-5, -5, 2); //DELETE JUST ACTIVATE FOR TESTING
            deactivate_slider("#bf-fdiaphragm");
            break;
        case 9:
            $("#diaphragm-penta").toggleClass("totally-hidden", false);
            deactivate_sqr_btn("#eyepiece-btn");
            diapragm_pos_fn(-5, -5, 2);
            $("#bf-fdiaphragm").slider("value", 100);
            break;
        case 10:
            $("#bf-caperture").slider("value", 77);
            deactivate_slider("#bf-caperture");
            diapragm_pos_fn(-5, -5, 13.0);
            $("#bf_set01_5").removeClass("bf-invisible");
            $("#bf_set01_5").addClass("bf-visible");
            $("#bf-noeyepiece").removeClass("bf-visible");
            $("#bf-noeyepiece").addClass("bf-invisible");
            $("#eyepiece-btn").css("cursor", "pointer");
            $("#eyepiece-btn").prop('value', "off");
            $("#eyepiece-btn").html("REMOVE");
            $("#eyepiece-btn").toggleClass("btn-active", false);
            gsap.to("#eyepiece-on", {
                duration: 0.5,
                ease: "power2.out",
                scale: 1,
                opacity: 1
            });
            break;
        case 11:
            $("#eyepiece-btn").toggleClass("current-control", false);
            $("#bf-caperture").slider("value", 77);
            $("#eyepiece-btn").prop('disabled', "true");
            $("#eyepiece-btn").css("cursor", "not-allowed");
            diapragm_pos_fn(-5, -5, 3.99);
            break;
        case 12:
            $("#condenser-btn").click();
            $("#bf-moveslide").slider("value", 100);
            deactivate_slider("#bf-moveslide");
            $("#bf-wh-balance").css({
                transform: 'translateX(0px)'
            });
            diapragm_pos_fn(-5, -5, 9.7);
            $("#bf-noeyepiece").addClass("bf-visible");
            $("#bf-noeyepiece").removeClass("bf-invisible");
            $("#bf-wh-balance").removeClass("bf-visible");
            $("#bf-wh-balance").addClass("bf-invisible");
            $('#bf-mid-img').removeAttr('src');
            activate_slider("#bf-moveslide");
            activate_sqr_btn("#eyepiece-btn");
            $("#eyepiece-btn").css("cursor", "pointer");
            $("#eyepiece-btn").prop('value', "on");
            $("#eyepiece-btn").html("REPLACE");
            gsap.to("#eyepiece-on", {
                duration: 0.5,
                ease: "power2.in",
                scale: 1.1,
                opacity: 0
            });
            break;
        case 13:
            deactivate_sqr_btn("#imgsoft-btn");
            $("#bf-wh-balance").css({
                transform: 'translateX(0px)'
            });
            $("#bf-moveslide").slider("value", 100);
            break;
        case 14:
            $("#imaging-modal").toggleClass("totally-hidden", true);
            deactivate_sqr_btn("#imgsoft-btn");
            activate_sqr_btn("#imgsoft-btn");
            deactivate_sqr_btn("#white-btn");
            break;
        case 15:
            deactivate_sqr_btn("#white-btn");
            activate_sqr_btn("#white-btn");
            $('#bf-wh-balance').attr('src', bf_set01_11.src);
            $("#bf-moveslide").slider("value", 0);
            deactivate_slider("#bf-moveslide");
            $("#bf-wh-balance").css({
                transform: 'translateX(' + _w * -1 + 'px)'
            });
            break;
        case 16:
            $("#bf-moveslide").slider("value", 0);
            $("#exposure").slider("value", 2);
            deactivate_slider("#exposure");
            $("#exposure-vals p").toggleClass("label-disabled", true);
            set_microimgs_fun(0, 7, "#bf-wh-balance");
            $("#bf-wh-balance").addClass("bf-visible");
            $("#bf-wh-balance").css({
                transform: 'translateX(' + _w * -1 + 'px)'
            });
            break;
        case 17:
            $("#exposure").slider("value", 2);
            $("#bf-microimgs img").removeClass("bf-visible");
            $("#bf-microimgs #bf_set03_1").replaceWith(sprites[1][0]);
            $("#bf-microimgs #bf_set03_2").replaceWith(sprites[1][5]);
            $("#bf-microimgs #bf_set03_3").replaceWith(sprites[1][6]);
            $("#bf-microimgs #bf_set03_4").replaceWith(sprites[1][7]);
            $("#bf_set02_3").addClass("bf-visible");
            deactivate_sqr_btn("#bf-capture-btn");
            deactivate_sqr_btn("#lut-btn");
            $("#histogram-modal").toggleClass("totally-hidden", true);
            LUT_bool = false;
            break;
        case 18:
            $("#exposure").slider("value", 5);
            //            deactivate_slider("#exposure");
            $("#bf-microimgs img").removeClass("bf-visible");
            $("#bf-microimgs #bf_set03_1").replaceWith(sprites[1][0]);
            $("#bf-microimgs #bf_set03_2").replaceWith(sprites[1][5]);
            $("#bf-microimgs #bf_set03_3").replaceWith(sprites[1][6]);
            $("#bf-microimgs #bf_set03_4").replaceWith(sprites[1][7]);
            $("#bf_set02_6").addClass("bf-visible");
            deactivate_sqr_btn("#bf-capture-btn");
            deactivate_sqr_btn("#lut-btn");
            activate_sqr_btn("#lut-btn");
            bf_exposure_10x_fun(5);
            $("#histogram-modal").toggleClass("totally-hidden", true);
            break;
        case 19:
            for (let i = 8; i >= 0; i--) {
                $("#bf-microimgs img:first-of-type").detach();
            }

            var reset_img_step19 = [sprites[2][3], sprites[2][2], sprites[2][1], sprites[1][4], sprites[1][3], sprites[1][2], sprites[1][1], sprites[2][0]];
            for (let id_val of reset_img_step19) {
                $(id_val).prependTo("#bf-microimgs");
                $("#bf-microimgs img").removeAttr("style");
            }
            $("#bf-microimgs img").removeClass("bf-visible");
            $("#bf_set02_5").addClass("bf-visible");

            deactivate_sqr_btn("#40x-btn");
            activate_sqr_btn("#40x-btn");
            activate_sqr_btn("#bf-capture-btn");
            $("#bf-capture-btn").toggleClass("current-control", false);

            $("#10x-btn").toggleClass("btn-active", true);
            $("#10x-btn").val("on");
            $("#imgsoft-btn").toggleClass("btn-active", true);
            $("#imgsoft-btn").val("on");
            $("#white-btn").toggleClass("btn-active", true);
            $("#white-btn").val("on");
            $("#lut-btn").toggleClass("btn-active", true);
            $("#lut-btn").val("on");

            $("#histogram-svg").attr("viewBox", "0 0 2005 1185");
            $("#spectrum-bar-1").toggleClass("totally-hidden", false);
            $("#spectrum-bar-2").toggleClass("totally-hidden", true);
            $("#histogram-bf-10x-frame").toggleClass("totally-hidden", false);
            $("#histogram-bf-40x-frame").toggleClass("totally-hidden", true);
            bf_exposure_10x_fun(4);
            $("#histogram-modal").toggleClass("totally-hidden", false);
            $("#imaging-modal").toggleClass("totally-hidden", false);
            $("#exposure").slider("option", "max", 7);
            $("#exposure").slider("value", 4);
            $("#bf-focus1").slider("option", "max", 60);
            $("#bf-focus1").slider("value", 40);
            deactivate_slider("#bf-focus1");
            break;
        case 20:
            $("#bf-microimgs img").removeClass("bf-visible");
            $("#bf_40xset01_9").addClass("bf-visible");
            $("#bf-focus1").slider("value", 80);
            deactivate_sqr_btn("#imgsoft-btn");
            activate_slider("#bf-focus1");
            break;
        case 21:
            $("#lut-btn").toggleClass("current-control", false);
            $("#exposure").toggleClass("current-slider", false);
            set_microimgs_fun(3, 8, "#bf_40xset01_5");
            $("#exposure").slider("value", 9);
            deactivate_sqr_btn("#imgsoft-btn");
            activate_sqr_btn("#imgsoft-btn");
            $("#imaging-modal").toggleClass("totally-hidden", true);
            $("#exposure-to").html("8ms");
            break;
        case 22:
            $("#exposure").slider("value", 9);
            activate_slider("#exposure");
            $("#histogram-modal").toggleClass("totally-hidden", true);
            $("#bf-microimgs img").removeClass("bf-visible");
            $("#bf-microimgs #bf_40xset03_1").replaceWith(sprites[4][0]);
            $("#bf-microimgs #bf_40xset03_2").replaceWith(sprites[4][8]);
            $("#bf-microimgs #bf_40xset03_3").replaceWith(sprites[4][9]);
            $("#bf-microimgs #bf_40xset03_4").replaceWith(sprites[4][10]);
            $("#bf-microimgs #bf_40xset03_5").replaceWith(sprites[4][11]);
            $("#bf-microimgs img").removeAttr("style");
            $("#bf_40xset02_10").addClass("bf-visible");
            deactivate_sqr_btn("#lut-btn");
            deactivate_sqr_btn("#bf-capture-btn");
            LUT_bool = false;
            break;
        case 23:
            $("#bf-mode div:nth-of-type(3)").toggleClass("current-control", false);
            $("#exposure").slider("value", 6);
            $("#bf-microimgs img").removeClass("bf-visible");
            $("#bf_40xset02_7").addClass("bf-visible");
            deactivate_sqr_btn("#lut-btn");
            activate_sqr_btn("#lut-btn");
            deactivate_sqr_btn("#bf-capture-btn");
            break;
        case 25:
            $("#fluograph-modal").toggleClass("totally-hidden", true);
            break;
        case 26:
            $("#main-lens").css("fill", "#989898");
            $("#light-path-filtered").css("stroke", "#CECECE");
            $(".light-path-emerge").css("stroke", "#CECECE");
            $("#fluograph-modal").toggleClass("totally-hidden", false);
            $(".mid-element").toggleClass("totally-hidden", true);
            deactivate_sqr_btn("#imgsoft-btn");
            $("#condenser-btn").click();
            break;
        case 27:
            switch (rgb_filter) {
                case "RFP":
                    $("#bf-microimgs img").not("#bf-microimgs img:nth-last-child(1) ,#bf-microimgs img:nth-last-child(2)").toggleClass("bf-visible", false);
                    $("#" + rgb_filter + "_10x_6").addClass("bf-visible");
                    $("#imaging-modal").toggleClass("totally-hidden", true);
                    $("#exposure").slider("value", 5);
                    deactivate_sqr_btn("#imgsoft-btn");
                    activate_sqr_btn("#imgsoft-btn");
                    break;
                case "GFP":
                    rgb_filter = "RFP";
                    rgb_sprite10x = 6;
                    rgb_sprite10x_lut = 7;
                    set_microimgs_fun(rgb_sprite10x, 12, "#" + rgb_filter + "_10x_6");
                    set_histogram_fun(rgb_sprite10x_lut, 12, "#" + rgb_filter + "_10x_lut_6");
                    $("#exposure").slider("value", 5);
                    LFM_step_num = 29;
                    next_step();
                    break;
                case "DAPI":
                    rgb_filter = "GFP";
                    rgb_sprite10x = 18;
                    rgb_sprite10x_lut = 22;
                    set_microimgs_fun(rgb_sprite10x, 12, "#" + rgb_filter + "_10x_6");
                    set_histogram_fun(rgb_sprite10x_lut, 12, "#" + rgb_filter + "_10x_lut_6");
                    $("#exposure").slider("value", 5);
                    LFM_step_num = 29;
                    next_step();
                    break;
            }
            break;
        case 28:
            $("#lut-modal").toggleClass("totally-hidden", true);
            deactivate_sqr_btn("#lut-btn");
            deactivate_sqr_btn("#bf-capture-btn");
            activate_slider("#exposure");
            set_microimgs_fun(rgb_sprite10x, 12, "#" + rgb_filter + "_10x_6");
            set_histogram_fun(rgb_sprite10x_lut, 12, "#" + rgb_filter + "_10x_lut_6");
            $("#exposure").slider("value", 5);
            LUT_bool = false;
            break;
        case 29:
            $("#lut-modal").toggleClass("totally-hidden", true);
            set_microimgs_fun(rgb_sprite10x, 12, "#" + rgb_filter + "_10x_10");
            set_histogram_fun(rgb_sprite10x_lut, 12, "#" + rgb_filter + "_10x_lut_10");
            deactivate_sqr_btn("#lut-btn");
            activate_sqr_btn("#lut-btn");
            deactivate_sqr_btn("#bf-capture-btn");
            $("#exposure").slider("value", 9);
            break;
        case 30:
            $("#imaging-modal").toggleClass("totally-hidden", false);
            $("#lut-modal").toggleClass("totally-hidden", false);
            $("#overlay10-modal").toggleClass("totally-hidden", true);
            $("#imgsoft-btn").toggleClass("btn-active", true);
            $("#imgsoft-btn").val("on");
            deactivate_sqr_btn("#40x-btn");
            $("#exposure").slider("option", "max", 10);
            $("#exposure").slider("value", 9);
            break;
        case 31:
            $("#exposure").slider("value", 9);
            rgb_sprite10x = 19;
            rgb_sprite10x_lut = 23;
            rgb_filter = "DAPI"
            set_microimgs_fun(rgb_sprite10x, 12, "#" + rgb_filter + "_10x_10");
            set_histogram_fun(rgb_sprite10x_lut, 12, "#" + rgb_filter + "_10x_lut_10");
            deactivate_sqr_btn("#40x-btn");
            activate_sqr_btn("#40x-btn");
            deactivate_sqr_btn("#imgsoft-btn");
            break;
        case 32:
            switch (rgb_filter) {
                case "RFP":
                    rgb_filter = "GFP";
                    rgb_sprite40x = 20;
                    rgb_sprite40x_lut = 24;
                    set_microimgs_fun(rgb_sprite40x, 10, "#" + rgb_filter + "_40x_2");
                    set_histogram_fun(rgb_sprite40x_lut, 10, "#" + rgb_filter + "_40x_lut_2");
                    $("#exposure").slider("option", "max", 10);
                    $("#exposure").slider("value", 1);
                    LFM_step_num = 35;
                    next_step();
                    break;
                case "GFP":
                    rgb_filter = "DAPI";
                    rgb_sprite40x = 21;
                    rgb_sprite40x_lut = 25;
                    set_microimgs_fun(rgb_sprite40x, 10, "#" + rgb_filter + "_40x_2");
                    set_histogram_fun(rgb_sprite40x_lut, 10, "#" + rgb_filter + "_40x_lut_2");
                    $("#exposure").slider("option", "max", 10);
                    $("#exposure").slider("value", 1);
                    LFM_step_num = 35;
                    next_step();
                    break;
                case "DAPI":
                    $("#imaging-modal").toggleClass("totally-hidden", true);
                    $("#lut-modal").toggleClass("totally-hidden", true);
                    set_microimgs_fun(rgb_sprite40x, 10, "#" + rgb_filter + "_40x_2");
                    set_histogram_fun(rgb_sprite40x_lut, 10, "#" + rgb_filter + "_40x_lut_2");
                    $("#exposure").slider("option", "max", 10);
                    $("#exposure").slider("value", 1);
                    deactivate_sqr_btn("#imgsoft-btn");
                    activate_sqr_btn("#imgsoft-btn");
                    deactivate_sqr_btn("#lut-btn");
                    break;
            }

            break;
        case 33:
            $("#lut-modal").toggleClass("totally-hidden", true);
            deactivate_sqr_btn("#lut-btn");
            LUT_bool = false;
            break;
        case 34:
            deactivate_sqr_btn("#lut-btn");
            activate_sqr_btn("#lut-btn");
            deactivate_sqr_btn("#bf-capture-btn");
            let fluo_40exposure = $("#exposure").slider("value");
            fluo_40exposure += 1;
            set_microimgs_fun(rgb_sprite40x, 10, "#" + rgb_filter + "_40x_" + fluo_40exposure);
            set_histogram_fun(rgb_sprite40x_lut, 10, "#" + rgb_filter + "_40x_lut_" + fluo_40exposure);
            $("#lut-modal").toggleClass("totally-hidden", true);
            break;
        case 36:
            deactivate_sqr_btn("#lut-btn");
            activate_sqr_btn("#lut-btn");
            let fluo_40_exposure = $("#exposure").slider("value");
            fluo_40_exposure += 1;
            set_microimgs_fun(rgb_sprite40x, 10, "#" + rgb_filter + "_40x_" + fluo_40_exposure);
            set_histogram_fun(rgb_sprite40x_lut, 10, "#" + rgb_filter + "_40x_lut_" + fluo_40_exposure);
            $("#lut-modal").toggleClass("totally-hidden", true);
            $("#imaging-modal").toggleClass("totally-hidden", false);
            $("#overlay40-modal").toggleClass("totally-hidden", true);
            break;
        case 38:
            $("#channel-3-checkbox").prop('checked', false);
            $("#channel-3-checkbox").prop('disabled', true);
            $("#channel-3 div.channel-div").toggleClass("current-control", false);
            break;
        case 39:
            $("#channel-3-checkbox").prop('checked', false);
            $("#channel-3-checkbox").prop('disabled', true);
            reset_slider("#gain3");
            $("#gain3").toggleClass("current-slider", false);
            totally_deactivate_channel("channel-3");
            break;
        case 40:
            reset_slider("#laser3");
            reset_slider("#gain3");
            break;
        case 41:
            reset_slider("#laser3");
            break;
        case 42:
            reset_dd("#image-size", 3);
            reset_dd("#pinhole-size", 4);
            $("#ost-txt").html("");
            break;
        case 43:
            reset_dd("#image-size", 3);
            deactivate_round_btn("#live-btn");
            break;
        case 44:
            tvCounter = 2;
            $("#single-light-path .light-path").css('opacity', '0');
            $(".monitor-label").html("");
            cancelAnimationFrame(rasterEffect);
            ctx_l.clearRect(0, 0, w_h, w_h);
            $("#live-btn").css("cursor", "");
            break;
        case 45:
            reset_dd("#look-up", 2);
            reset_slider("#gain3", 25);
            $("#gain3 .ui-slider-handle").text("40V");
            displayed_img = sprites[26][0];
            break;
        case 46:
            reset_slider("#laser3", 5);
            reset_slider("#gain3", 25);
            $("#gain3 .ui-slider-handle").text("40V");
            $("#laser3 .ui-slider-handle").text("5%");
            displayed_img = sprites[27][2];
            break;
        case 47:
            reset_slider("#laser3", 5);
            $("#laser3 .ui-slider-handle").text("5%");
            deactivate_slider("#offset3");
            // $("#offset3").slider("disable");
            break;
        case 48:
            reset_slider("#offset3", 0);
            reset_dd("#look-up", 3, 2);
            deactivate_dd("#look-up");
            break;
        case 49:
            displayed_img = sprites[29][3];
            unhighlight_live_btn();
            break;
        case 50:
            cancelAnimationFrame(rasterEffect);
            tvCounter = 2;
            ch3_lightpath_fn();
            activate_round_btn("#live-btn");
            $("#close-conf-scenarios").trigger("click");
            $("#conf-txt-modal").toggleClass("totally-hidden", true);
            $("#live-btn").toggleClass("controls-btn-active", true);
            deactivate_round_btn("#capture-btn");
            $("#capture-btn").toggleClass("btn-disabled", false);
            raster_it();
            break;
        case 51:
            break;
        case 52:

            break;
        case 53:
            break;
        case 54:
            activate_dd("#objective");
            deactivate_dd("#image-size");
            $("#ost-txt").html("6.87&#181;m");
            LFM_step_num = 52;
            break;
        case 55:
            reset_dd("#image-size", 3, 2);
            deactivate_round_btn("#live-btn");
            break;
        case 56:
            displayed_img = sprites[26][2];
            $("#live-btn").css("cursor", "");
            reset_slider("#zpos", 50);
            // $("#zpos").slider("disable");
            deactivate_slider("#zpos");
            $("#zpos-div p").toggleClass("label-disabled", true);
            $("#zpinhole-title").toggleClass("pinhole-title-disabled", true);
            $("#single-light-path .light-path").css('opacity', '0');
            draw_single();
            cancelAnimationFrame(rasterEffect);
            break;
        case 57:
            displayed_img = sprites[30][9];
            reset_slider("#zpos", 50);
            $("#zpos").slider("enable");
            deactivate_dd("#look-up");
            break;
        case 58:
            displayed_img = sprites[30][8];
            reset_dd("#look-up", 3, 3);
            reset_slider("#gain3", 45);
            // $("#gain3").slider("disable");
            deactivate_slider("#gain3");
            break;
        case 59:
            displayed_img = sprites[31][5];
            reset_slider("#laser3", 20);
            // $("#laser3").slider("disable");
            deactivate_slider("#laser3");
            break;
        case 60:
            displayed_img = sprites[32][5];
            reset_slider("#offset3", 0);
            // $("#offset3").slider("disable");
            deactivate_slider("#offset3");
            break;
        case 61:
            reset_dd("#look-up", 3, 2);
            deactivate_dd("#look-up");
            break;
        case 62:
            displayed_img = sprites[33][6];
            unhighlight_live_btn();
            break;
        case 63:
            cancelAnimationFrame(rasterEffect);
            $("#live-btn").css("cursor", "");
            tvCounter = 2;
            fRate = 6;
            $("#fps-txt").html((fRate / 12).toFixed(3));
            $("#single-light-path .light-path").css('opacity', '1');
            activate_round_btn("#live-btn");
            $("#close-conf-scenarios").trigger("click");
            $("#conf-txt-modal").toggleClass("totally-hidden", true);
            $("#live-btn").toggleClass("controls-btn-active", true);
            deactivate_round_btn("#capture-btn");
            $("#capture-btn").toggleClass("btn-disabled", false);
            raster_it();
            break;
        case 64:
            break;
        case 65:
            $("#single-light-path .light-path").css('opacity', '0');
            reset_dd("#image-size", 3, 2);
            cancelAnimationFrame(rasterEffect);
            displayed_img = sprites[26][4];
            draw_single();
            deactivate_round_btn("#live-btn");
            deactivate_round_btn("#capture-btn");
            $("#modal-planes").toggleClass("totally-hidden", false);
            deactivate_sqr_btn("#modal-back-btn");
            deactivate_dd("#look-up");
            break;
        case 66:
            displayed_img = sprites[26][3];
            reset_dd("#look-up", 3, 3);
            unhighlight_live_btn();
            break;
        case 67:
            if (rasterEffect != undefined) cancelAnimationFrame(rasterEffect);
            $("#conf-txt-modal").toggleClass("totally-hidden", true);
            tvCounter = 2;
            fRate = 6;
            $("#fps-txt").html((fRate / 12).toFixed(3));
            $("#single-light-path .light-path").css('opacity', '1');
            $("#live-btn").css("cursor", "");
            activate_round_btn("#live-btn");
            $("#live-btn").toggleClass("controls-btn-active", true);
            deactivate_round_btn("#capture-btn");
            raster_it();
            break;
        case 68:
            reset_dd("#pinhole-size", 4, 4);
            $("#label-r").html("");
            tvCounter = 2;
            ctx_r.clearRect(0, 0, w_h, w_h);
            break;
        case 69:
            tvCounter = 2;
            $("#ost-txt").html("1.45&#181;m");
            if (rasterEffect != undefined) cancelAnimationFrame(rasterEffect);
            displayed_img = sprites[34][0];
            draw_single();
            draw_single(ctx_r, sprites[34][0]);
            $("#conf-txt-modal").toggleClass("totally-hidden", true);
            tvCounter = 2;
            fRate = 6;
            $("#fps-txt").html((fRate / 12).toFixed(3));
            deactivate_round_btn("#capture-btn");
            reset_dd("#pinhole-size", 1);
            break;
        case 70:
            tvCounter = 2;
            $("#label-r").html("PINHOLE = 1.0 AU");
            draw_single(ctx_r, sprites[34][0]);
            break;
        case 71:
            LFM_step_num = 70;
            $("#label-r").html("PINHOLE = 1.0 AU");
            $("#pinhole01-modal").toggleClass("totally-hidden", true);
            draw_single(ctx_r, sprites[34][0]);
            break;
        case 72:
            tvCounter = 2;
            $("#ost-txt").html("8.43&#181;m");
            displayed_img = sprites[34][1];
            if (rasterEffect != undefined) cancelAnimationFrame(rasterEffect);
            $("#conf-txt-modal").toggleClass("totally-hidden", true);
            deactivate_round_btn("#capture-btn");
            reset_dd("#pinhole-size", 1);
            draw_single(ctx_l, sprites[34][1]);
            draw_single(ctx_r, sprites[34][1]);
            break;
        case 73:
            tvCounter = 2;
            $("#label-r").html("PINHOLE = OPEN");
            draw_single();
            draw_single(ctx_r, sprites[34][1]);
            reset_dd("#look-up", 2, 2);
            deactivate_dd("#look-up");
            $("#pinhole02-modal").toggleClass("totally-hidden", true);
            break;
        case 74:
            reset_dd("#pinhole-size", 4, 8);
            break;
        case 75:
            $("#ost-txt").html("1.12&#181;m");
            $("#conf-txt-modal").toggleClass("totally-hidden", true);
            if (rasterEffect != undefined) cancelAnimationFrame(rasterEffect);
            $("#single-light-path .light-path").css('opacity', '0');
            deactivate_round_btn("#capture-btn");
            draw_single(ctx_l, sprites[34][3]);
            break;
        case 76:
            draw_single(ctx_l, sprites[34][3]);
            break;
        case 77:
            draw_single(ctx_l, sprites[35][0]);
            deactivate_dd("#look-up");
            break;
        case 78:
            draw_single(ctx_l, sprites[35][0]);
            deactivate_round_btn("#live-btn");
            break;
        case 79:
            $("#live-btn").css("cursor", "");
            cancelAnimationFrame(rasterEffect);
            $("#single-light-path .light-path").css('opacity', '0');
            draw_single(ctx_l, sprites[35][1]);
            break;
        case 80:
            cancelAnimationFrame(rasterEffect);
            tvCounter = 2;
            $("#single-light-path .light-path").css('opacity', '1');
            activate_round_btn("#live-btn");
            $("#live-btn").toggleClass("controls-btn-active", true);
            $("#close-conf-scenarios").trigger("click");
            $("#conf-txt-modal").toggleClass("totally-hidden", true);
            deactivate_round_btn("#capture-btn");
            $("#capture-btn").toggleClass("btn-disabled", false);
            raster_it();
            fRate = 12;
            $("#fps-txt").html((fRate / 12).toFixed(3));
            break;
        case 81:
            tvCounter = 2;
            draw_single();
            $("#conf-txt-modal").toggleClass("totally-hidden", true);
            break;
        case 82:
            deactivate_round_btn("#live-btn");
            displayed_img = sprites[35][2];
            draw_single();
            break;
        case 83:
            $("#live-btn").css("cursor", "");
            cancelAnimationFrame(rasterEffect);
            $("#single-light-path .light-path").css('opacity', '0');
            draw_single(ctx_l, sprites[35][2]);

            break;
        case 84:
            cancelAnimationFrame(rasterEffect);
            tvCounter = 2;
            activate_round_btn("#live-btn");
            $("#live-btn").toggleClass("controls-btn-active", true);
            $("#close-conf-scenarios").trigger("click");
            $("#conf-txt-modal").toggleClass("totally-hidden", true);
            deactivate_round_btn("#capture-btn");
            $("#capture-btn").toggleClass("btn-disabled", false);
            $("#single-light-path .light-path").css('opacity', '1');
            raster_it();
            fRate = 2;
            $("#fps-txt").html((fRate / 12).toFixed(3));
            break;
        case 85:
            draw_single();
            $("#conf-txt-modal").toggleClass("totally-hidden", true);
            reset_dd("#look-up", 3, 2);
            deactivate_dd("#look-up");
            $("#dwell-modal").toggleClass("totally-hidden", true);
            break;
        case 86:

            break;
        case 87:
            deactivate_round_btn("#live-btn");
            break;
        case 88:
            cancelAnimationFrame(rasterEffect);
            displayed_img = sprites[35][4];
            draw_single();
            $("#single-light-path .light-path").css('opacity', '0');
            $("#live-btn").css("cursor", "");
            reset_dd("#image-size", 2, 3);
            deactivate_dd("#image-size");

            break;
        case 89:
            fRate = 6;
            $("#fps-txt").html((fRate / 12).toFixed(3));
            displayed_img = sprites[36][1];
            unhighlight_live_btn();
            break;
        case 90:
            parrays_bool = false;
            if (rasterEffect != undefined) cancelAnimationFrame(rasterEffect);
            if (rasterZoomEffect != undefined) cancelAnimationFrame(rasterZoomEffect);
            tvCounter = 2;
            fRate = 1.5;
            $("#fps-txt").html((fRate / 12).toFixed(3));
            $("#single-light-path .light-path").css('opacity', '1');
            save_w_h = 1024;
            displayed_img = sprites[36][5];
            $("#live-btn").css("cursor", "");
            activate_round_btn("#live-btn");
            $("#live-btn").toggleClass("controls-btn-active", true);
            $("#image-size-button .ui-selectmenu-text").html("1024 x 1024");
            deactivate_dd("#image-size");
            // $("#zoom").slider("disable");
            $("#zoom").slider("value", 0);
            deactivate_slider("#zoom");
            raster_it();
            $("#close-conf-scenarios").trigger("click");
            $("#conf-txt-modal").toggleClass("totally-hidden", true);
            break;
        case 91:
            alert("nothing here");
            break;
        case 92:
            deactivate_dd("#scan-mode");
            break;
        case 93:

            break;
        case 94:
            deactivate_round_btn("#live-btn");
            break;
        case 95:
            $("#live-btn").css("cursor", "");
            cancelAnimationFrame(rasterEffect);
            $("#single-light-path .light-path").css('opacity', '0');
            draw_single(ctx_l, sprites[36][5]);
            break;
        case 96:
            $("#channel-4 div.channel-div").toggleClass("current-control", false);
            cancelAnimationFrame(rasterEffect);
            tvCounter = 2;
            fRate = 6;
            $("#fps-txt").html((fRate / 12).toFixed(3));
            $("#single-light-path .light-path").css('opacity', '1');
            activate_round_btn("#live-btn");
            $("#live-btn").toggleClass("controls-btn-active", true);
            $("#channel-4-checkbox").css("cursor", "");
            $("#channel-4-checkbox").prop('checked', false);
            $("#channel-4-checkbox").prop('disabled', true);
            raster_it();
            break;
        case 97:
            $("#ost-txt").html("1.45&#181;m");
            $("#channel-4-checkbox").prop('checked', false);
            $("#channel-4-checkbox").prop('disabled', true);
            reset_slider("#laser4", 0);
            reset_slider("#gain4", 0);
            draw_single(ctx_l, sprites[37][0]);
            deactivate_round_btn("#live-btn");
            break;
        case 98:
            $("#simultaneous-light-path .light-path").css('opacity', '0');
            $("#single-light-path .light-path").css('opacity', '0');
            $("#live-btn").css("cursor", "");
            $("#label-r").html("");
            if (rasterEffect != undefined) cancelAnimationFrame(rasterEffect);
            if (rasterEffect_r != undefined) cancelAnimationFrame(rasterEffect_r);
            draw_single(ctx_l, sprites[37][0]);
            ctx_r.clearRect(0, 0, w_h, w_h);
            break;
        case 99:
            if (rasterEffect != undefined) cancelAnimationFrame(rasterEffect);
            if (rasterEffect_r != undefined) cancelAnimationFrame(rasterEffect_r);
            tvCounter = 2;
            fRate = 3;
            $("#fps-txt").html((fRate / 12).toFixed(3));
            $("#simultaneous-light-path .light-path").css('opacity', '1');
            activate_round_btn("#live-btn");
            $("#live-btn").toggleClass("controls-btn-active", true);
            deactivate_round_btn("#capture-btn");
            $("#capture-btn").toggleClass("btn-disabled", false);
            $("#conf-txt-modal").toggleClass("totally-hidden", true);
            raster_it();
            raster_it_r();
            break;
        case 100:
            tvCounter = 2;
            //            draw_single();
            draw_single(ctx_l, sprites[37][0]);
            draw_single(ctx_r, sprites[37][1]);
            $("#conf-txt-modal").toggleClass("totally-hidden", true);
            reset_dd("#scan-mode", 1, 1);
            deactivate_dd("#scan-mode");
            break;
        case 101:
            deactivate_round_btn("#capture-btn");
            draw_single(ctx_l, sprites[37][0]);
            draw_single(ctx_r, sprites[37][1]);
            $("#single-light-path .light-path").css('opacity', '0');
            $("#capture-btn").toggleClass("btn-disabled", false);
            if (rasterEffect != undefined) cancelAnimationFrame(rasterEffect);
            if (rasterEffect_r != undefined) cancelAnimationFrame(rasterEffect_r);
            $("#conf-txt-modal").toggleClass("totally-hidden", true);
            break;
        case 102:
            ctx_l.clearRect(0, 0, w_h, w_h);
            ctx_r.clearRect(0, 0, w_h, w_h);
            $("#multich03-modal").toggleClass("totally-hidden", true);
            break;
        case 103:
            draw_single(ctx_l, sprites[37][3]);
            draw_single(ctx_r, sprites[37][4]);
            deactivate_round_btn("#live-btn");
            $("#channel-2-checkbox").prop('checked', false);
            $("#channel-2-checkbox").prop('disabled', true);
            $("#canvasf-modal").toggleClass("totally-hidden", true);
            reset_slider("#laser2", 0);
            reset_slider("#gain2", 0);
            totally_deactivate_channel("channel-2");
            break;
        case 104:
            $("#live-btn").css("cursor", "");
            $("#label-l").html("CHANNEL 3");
            $("#label-r").html("CHANNEL 4");
            $("#single-light-path .light-path").css('opacity', '0');
            if (rasterEffect != undefined) cancelAnimationFrame(rasterEffect);
            if (rasterEffect_r != undefined) cancelAnimationFrame(rasterEffect_r);
            if (rasterEffect_f != undefined) cancelAnimationFrame(rasterEffect_f);
            draw_single(ctx_l, sprites[37][3]);
            draw_single(ctx_r, sprites[37][4]);
            break;
        case 105:
            if (rasterEffect != undefined) cancelAnimationFrame(rasterEffect);
            if (rasterEffect_r != undefined) cancelAnimationFrame(rasterEffect_r);
            if (rasterEffect_f != undefined) cancelAnimationFrame(rasterEffect_f);
            tvCounter = 2;
            fRate = 6;
            $("#fps-txt").html((fRate / 12).toFixed(3));
            ch2_lightpath_fn();
            $("#close-conf-scenarios").trigger("click");
            activate_round_btn("#live-btn");
            $("#live-btn").toggleClass("controls-btn-active", true);
            deactivate_round_btn("#capture-btn");
            $("#capture-btn").toggleClass("btn-disabled", false);
            $("#conf-txt-modal").toggleClass("totally-hidden", true);
            raster_it(true, true);
            $("#multich04-modal").toggleClass("totally-hidden", true);
            break;
        case 106:
            break;
        case 107:
            $("#ost-txt").html("1.63&#181;m");
            $("#label-l").html("");
            $("#label-r").html("");
            if (rasterEffect != undefined) cancelAnimationFrame(rasterEffect);
            ctx_l.clearRect(0, 0, w_h, w_h);
            deactivate_round_btn("#live-btn");
            $("#live-btn").css("cursor", "");
            $('#channel-2-checkbox').css('cursor', '');
            $("#channel-2-checkbox").prop('checked', true);
            $("#channel-2-checkbox").prop('disabled', false);
            activate_channel("channel-2");
            $("#channel-2 .ui-slider-vertical").slider("disable");
            $('#channel-4-checkbox').css('cursor', '');
            $("#channel-4-checkbox").prop('checked', true);
            $("#channel-4-checkbox").prop('disabled', false);
            activate_channel("channel-4");
            $("#channel-4 .ui-slider-vertical").slider("disable");
            reset_slider("#zpos", 114);
            $("#zpos").slider("disable");
            $("#zpos-div p").toggleClass("label-disabled", true);
            $("#zpinhole-title").toggleClass("pinhole-title-disabled", true);
            deactivate_sqr_btn("#bottomz-btn");
            $("#bottomz-label").css('opacity', '1');
            $("#bottomz-label").toggleClass("label-disabled", true);
            $("#single-light-path .light-path").css('opacity', '0');
            break;
        case 108:
            unhighlight_live_btn();
            reset_slider("#zpos", 114);
            displayed_img = sprites[38][96];
            deactivate_sqr_btn("#topz-btn");
            $("#bottomz-label").css('opacity', '1');
            $("#bottomz-label").toggleClass("label-disabled", true);
            deactivate_sqr_btn("#bottomz-btn");
            $("#topz-label").css('opacity', '1');
            $("#topz-label").toggleClass("label-disabled", true);
            break;
        case 109:
            displayed_img = sprites[38][0];
            $("#topz-label").css('opacity', '1');
            reset_slider("#zpos", 0);
            deactivate_sqr_btn("#topz-btn");
            $("#zpos").slider("enable");
            reset_dd("#step-size");
            deactivate_dd("#step-size");
            break;
        case 110:
            $("#zstacks-modal").toggleClass("totally-hidden", true);
            activate_dd("#step-size");
            unhighlight_live_btn();
            break;
        case 111:
            fRate = 6;
            $("#fps-txt").html((fRate / 12).toFixed(3));
            if (rasterEffect != undefined) cancelAnimationFrame(rasterEffect);
            if (rasterEffect_r != undefined) cancelAnimationFrame(rasterEffect_r);
            if (rasterEffect_f != undefined) cancelAnimationFrame(rasterEffect_f);
            displayed_img = sprites[38][($("#zpos").slider("value"))];
            $("#live-btn").css("cursor", "");
            activate_round_btn("#live-btn");
            $("#live-btn").toggleClass("controls-btn-active", true);
            $("#conf-txt-modal").toggleClass("totally-hidden", true);
            raster_it();
            ch3_lightpath_fn();
            break;
        case 112:
            tvCounter = 2;
            draw_single(ctx_r, displayed_img_r);
            $("#conf-txt-modal").toggleClass("totally-hidden", true);
            $("#videoz-modal").toggleClass("totally-hidden", true);
            $("#single-light-path .light-path").css('opacity', '0');
            break;
        case 113:
            reset_dd("#step-size", 3, 1);
            deactivate_dd("#step-size");
            break;
        case 114:
            $('#zstacks-video').attr('src', zstack_video_1.src);
            $("#videoz-txt").html("Channel 3 3D image projection and rotation.");
            if (rasterEffect != undefined) cancelAnimationFrame(rasterEffect);
            draw_single(ctx_l, sprites[38][200]);
            $("#conf-txt-modal").toggleClass("totally-hidden", true);
            $("#single-light-path .light-path").css('opacity', '0');
            break;
        case 115:
            draw_single(ctx_l, sprites[38][200]);
            $("#videoz-modal").toggleClass("totally-hidden", true);
            break;
        case 116:
            $("#channel-2 div.channel-div").toggleClass("current-control", false);
            $("#channel-2-checkbox").prop('checked', false);
            $("#channel-2-checkbox").prop('disabled', true);
            break;
        case 117:
            $("#label-l").html("");
            $("#label-r").html("");
            $("#channel-2-checkbox").prop('checked', false);
            $("#channel-2-checkbox").prop('disabled', true);
            $("#channel-4 div.channel-div").toggleClass("current-control", false);
            $("#channel-4-checkbox").prop('checked', false);
            $("#channel-4-checkbox").prop('disabled', true);
            break;
        case 118:
            ctx_l.clearRect(0, 0, w_h, w_h);
            ctx_f.clearRect(0, 0, w_h, w_h);
            $("#single-light-path .light-path").css('opacity', '0');
            draw_single(ctx_l, sprites[38][200]);
            if (rasterEffect != undefined) cancelAnimationFrame(rasterEffect);
            if (rasterEffect_r != undefined) cancelAnimationFrame(rasterEffect_r);
            if (rasterEffect_f != undefined) cancelAnimationFrame(rasterEffect_f);
            $("#conf-txt-modal").toggleClass("totally-hidden", true);
            $("#videoz-txt").html("Channel 3 3D image projection and rotation.");
            $('#zstacks-video').attr('src', zstack_video_2.src);
            $("#canvasf-modal").toggleClass("totally-hidden", true);
            $("#channel-4-checkbox").prop('checked', false);
            $("#channel-4-checkbox").prop('disabled', true);
            break;
        case 119:
            $("#close-conf-scenarios").trigger("click");
            $("#conf-txt-modal").toggleClass("totally-hidden", true);
            $("#videoz-modal").toggleClass("totally-hidden", true);
            if (rasterEffect != undefined) cancelAnimationFrame(rasterEffect);
            if (rasterEffect_r != undefined) cancelAnimationFrame(rasterEffect_r);
            if (rasterEffect_f != undefined) cancelAnimationFrame(rasterEffect_f);
            break;
        case 121: //SMLM
            deactivate_round_btn("#smlm-live-btn");
            reset_dd("#smlm-objective", 7);
            break;
        case 122:
            stop_imgSeqAnimation(0);
            $("#smlm-light-path .light-path").css('opacity', '0');
            smlm_ctx_l.clearRect(0, 0, 512, 512);
            $("#smlm-live-btn").css("cursor", "");
            $("#channel-1-checkbox").prop('checked', false);
            $("#channel-1-checkbox").prop('disabled', true);
            $("#smlm-channel-1-div").toggleClass("current-control", false);
            $("#smlm-laser").toggleClass("current-slider", false);
            reset_slider("#smlm-laser", 0);
            reset_slider("#smlm-laser", 0);
            break;
        case 123:
            stop_imgSeqAnimation(0);
            deactivate_dd("#smlm-exposure");
            $("#channel-1-checkbox").prop('checked', false);
            reset_slider("#smlm-laser", 0);
            break;
        case 124:
            reset_slider("#smlm-focus", 0);
            deactivate_slider("#smlm-focus");
            $("#smlm-exposure").val("2");
            reset_dd("#smlm-exposure", 2, 0);
            break;
        case 125:
            reset_slider("#smlm-focus", 0);
            reset_dd("#smlm-exposure", 2);
            $("#smlm-exposure-button .ui-selectmenu-text").html("200 ms");
            break;
        case 126:
            change_animation(49);
            unhighlight_live_btn("#smlm-live-btn");
            break;
        case 127:
            $("#smlm-light-path .light-path").css('opacity', '1');
            $("#smlm-live-btn").css("cursor", "");
            activate_round_btn("#smlm-live-btn");
            deactivate_round_btn("#smlm-capture-btn");
            imgSeqAnimation(false, 0, 5, smlm_data_ch1, undefined, undefined, 45);
            $("#smlm-live-btn").toggleClass("controls-btn-active", true);
            break;
        case 128:
            deactivate_round_btn("#smlm-live-btn");
            break;
        case 129:

            break;
        case 130:
            smlm_data_ch1[0].swidth = 512;
            // change_animation(63);         
            $("#smlm-light-path .light-path").css('opacity', '0');
            $("#smlm-live-btn").css("cursor", "");
            $("#smlm-imgsize").val("2");
            $("#smlm-imgsize").selectmenu("refresh");
            deactivate_dd("#smlm-imgsize");
            stop_imgSeqAnimation(0);
            break;
        case 131:
            smlm_data_ch1[0].swidth = 512;
            // change_animation(66);  
            $("#smlm-imgsize").val("2");
            $("#smlm-imgsize").selectmenu("refresh");
            reset_dd("#smlm-exposure", 1);
            $("#smlm-exposure-button .ui-selectmenu-text").html("500 ms");
            break;
        case 132:
            change_animation(66);
            deactivate_slider("#smlm-laser");
            $("#smlm-laser").slider("value", 1);
            $("#smlm-laser .ui-slider-handle").text("1%");
            break;
        case 133:
            unhighlight_live_btn("#smlm-live-btn");
            $("#smlm-laser").slider("value", 1);
            $("#smlm-laser .ui-slider-handle").text("1%");
            change_animation(72);
            break;
        case 134:
            $("#smlm-light-path .light-path").css('opacity', '1');
            $("#smlm-live-btn").css("cursor", "");
            activate_round_btn("#smlm-live-btn");
            change_animation(92, 10);
            $("#smlm-live-btn").toggleClass("controls-btn-active", true);
            deactivate_dd("#smlm-frames");
            break;
        case 135:
            resetCanvasVideo();
            $("#smlm-light-path .light-path").css('opacity', '0');
            draw_single(smlm_ctx_l, sprites[95][0]);
            $("#smlm-frames").val("0");
            $("#smlm-frames").selectmenu("refresh");
            deactivate_dd("#smlm-frames");
            deactivate_round_btn("#smlm-live-btn");
            deactivate_round_btn("#smlm-capturesmlm-btn");
            break;
        case 136:
            resetCanvasVideo();
            draw_single(smlm_ctx_l, sprites[95][0]);
            $("#smlm-capturesmlm-btn").css("cursor", "");
            deactivate_dd("#smlm-dataset");
            break;
        case 137:

            break;
        case 138:
            $("#smlm-dataset-button .ui-selectmenu-text").html("");
            reset_slider("#int-threshold", 0);
            draw_single(smlm_ctx_r, sprites[102][1]);
            deactivate_slider("#int-threshold");
            $("#int-threshold-range").toggleClass("label-disabled", true);
            break;
        case 139:
            smlm_ctx_r.drawImage(sprites[96][11], 0, 0, w_h, w_h);
            reset_slider("#int-threshold", 0);
            deactivate_dd("#smlm-algorithm");
            break;
        case 140:
            resetCanvasVideo();
            $("#smlm-light-path .light-path").css('opacity', '0');
            $("#smlm-algorithm").val("0");
            $("#smlm-algorithm").selectmenu("refresh");
            deactivate_round_btn("#smlm-processsmlm-btn");
            draw_single(smlm_ctx_l, sprites[102][0]);
            draw_single(smlm_ctx_r, sprites[96][6]);
            break;
        case 141:
            resetCanvasVideo();
            deactivate_dd("#smlm-display");
            draw_single(smlm_ctx_l, sprites[102][0]);
            draw_single(smlm_ctx_r, sprites[96][6]);
            break;
        case 142:
            $("#smlm-display").val("0");
            $("#smlm-display-button .ui-selectmenu-text").html("");
            draw_single(smlm_ctx_l, sprites[102][2]);
            draw_single(smlm_ctx_r, sprites[102][3]);
            deactivate_dd("#smlm-display");
            break;
        case 143:
            draw_single(smlm_ctx_l, sprites[97][4]);
            $("#smlm-act-laser-txt").toggleClass("label-disabled", true);
            draw_single(smlm_ctx_r, smlm_displayed_img_143);
            $('#actlaser-checkbox').css('cursor', 'not-allowed');
            $("#actlaser-checkbox").prop('checked', false);
            $("#actlaser-checkbox").prop('disabled', true);
            $("#smlm-act-laser-div").toggleClass("current-control", false);
            activate_dd("#smlm-display");
            $("#int-threshold").slider("value", 57);
            $("#smlm-algorithm").val("1");
            $("#smlm #smlm-algorithm-button .ui-selectmenu-text").html("Gaussian with Least Squares");
            break;
        case 144:
            $("#actlaser-checkbox").prop('checked', false);
            $(".laser-stats").toggleClass("totally-hidden", true);
            $("#inside-smlm-channel4 .stats").toggleClass("stats-disabled", true);
            reset_dd("#smlm-frames", 3);
            $("#smlm #smlm-frames-button .ui-selectmenu-text").html("5000");
            deactivate_dd("#smlm-frames");
            break;
        case 145:
            resetCanvasVideo();
            smlm_ctx_l.clearRect(0, 0, w_h, w_h);
            smlm_ctx_r.clearRect(0, 0, w_h, w_h);
            draw_single(smlm_ctx_l, sprites[98][0]);
            deactivate_round_btn("#smlm-capturesmlm-btn");
            reset_dd("#smlm-frames", 5, 0);
            break;
        case 146:
            resetCanvasVideo();
            draw_single(smlm_ctx_l, sprites[98][0]);
            $("#smlm-capturesmlm-btn").css("cursor", "");
            deactivate_dd("#smlm-dataset");
            break;
        case 147:

            break;
        case 148:
            reset_dd("#smlm-dataset", 2, 0);
            reset_slider("#int-threshold", 0);
            draw_single(smlm_ctx_r, sprites[102][5]);
            deactivate_slider("#int-threshold");
            $("#int-threshold-range").toggleClass("label-disabled", true);
            break;
        case 149:
            smlm_ctx_r.drawImage(sprites[99][11], 0, 0, w_h, w_h);
            reset_slider("#int-threshold", 0);
            deactivate_dd("#smlm-algorithm");
            break;
        case 150:
            resetCanvasVideo();
            $("#smlm-light-path .light-path").css('opacity', '0');
            $("#smlm-algorithm").val("0");
            $("#smlm-algorithm").selectmenu("refresh");
            deactivate_round_btn("#smlm-processsmlm-btn");
            draw_single(smlm_ctx_l, sprites[102][4]);
            draw_single(smlm_ctx_r, sprites[99][6]);
            break;
        case 151:
            resetCanvasVideo();
            smlm_ctx_l.drawImage(bufferC_LM_01, 0, 0, w_h, w_h);
            deactivate_dd("#smlm-display");
            draw_single(smlm_ctx_l, sprites[102][4]);
            draw_single(smlm_ctx_r, sprites[99][6]);
            break;
        case 152:
            $('#drift-checkbox').css('cursor', 'not-allowed');
            $("#drift-checkbox").prop('checked', false);
            $("#drift-checkbox").prop('disabled', true);
            $("#smlm-drift").toggleClass("current-control", false);
            smlm_drift_bol = false;
            smlm_drift_switch = 0;
            draw_single(smlm_ctx_l, sprites[102][6]);
            draw_single(smlm_ctx_r, sprites[102][7]);
            $("#smlm-display").val("0");
            $("#smlm-display-button .ui-selectmenu-text").html("");
            deactivate_dd("#smlm-display");
            break;
        case 153:
            break;
        case 154:
            break;
        case 155:
            deactivate_dd("#sted-objective");
            break;
        case 156:
            reset_dd("#sted-objective", 7);
            deactivate_dd("#sted-image-size");
            break;
        case 157:
            reset_dd("#sted-image-size", 2);
            deactivate_dd("#sted-pixel-dwell");
            break;
        case 158:
            reset_dd("#sted-pixel-dwell", 2);
            $('#sted-channel-1-checkbox').css('cursor', 'not-allowed');
            $("#sted-channel-1-checkbox").prop("checked", false);
            $("#sted-channel-1").toggleClass("disabled-channel", true);
            $("#sted-channel-1-laser").slider("value", 0);
            deactivate_slider("#sted-channel-1-laser");
            $("#sted-channel-1 div#sted-channel-1-div").toggleClass("current-control", false);
            $("#sted-channel-1-checkbox").prop('disabled', true);
            break;
        case 159:
            deactivate_round_btn("#sted-live-btn");
            $("#sted-channel-1-checkbox").prop("checked", false);
            $("#sted-channel-1").toggleClass("disabled-channel", true);
            $("#sted-channel-1 div#sted-channel-1-div").toggleClass("current-control", true);
            $("#sted-channel-1-laser").slider("value", 0);
            break;
        case 160:
            $("#sted-light-path #sted-fluorescence-path").css('opacity', '0');
            $("#sted-light-path #sted-exc-laser-path").css('opacity', '0');
            $("#capture-sted-lightpath").css('opacity', '0');
            cancelAnimationFrame(rasterEffect);
            sted_ctx_l.clearRect(0, 0, w_h, w_h);
            break;
        case 161:
            deactivate_slider("#sted-zoom");
            $("#sted-zoom-val").toggleClass("label-disabled", true);
            $("#pixel-size-div").toggleClass("div-disabled", true);
            break;
        case 162:
            cancelAnimationFrame(rasterEffect);
            tvCounter = 2;
            fRate = 6;
            displayed_img = sprites[103][0];
            raster_it(false, true, sted_ctx_l);
            $("#sted-live-btn").toggleClass("current-control", false);
            $("#sted-live-btn").toggleClass("controls-btn-active", true);
            $("#sted-live-btn").prop('disabled', "true");
            $("#sted-live-btn").css("cursor", "not-allowed");
            $("#sted-zoom").slider("value", 0);
            $("#pixel-size-txt").html("120 nm");
            break;
        case 163:
            fRate = 6;
            $("#sted-light-path #sted-fluorescence-path").css('opacity', '1');
            $("#sted-light-path #sted-exc-laser-path").css('opacity', '1');
            $("#capture-sted-lightpath").css('opacity', '1');
            displayed_img = sprites[103][1];
            raster_it(false, true, sted_ctx_l);
            deactivate_round_btn("#sted-capture-btn");
            activate_round_btn("#sted-live-btn");
            break;
        case 164:
            break;
        case 165:
            deactivate_slider("#sted-channel-1-laser");
            break;
        case 166:
            deactivate_slider("#sted-laser");
            $("#sted-channel-1-laser").slider("value", 2);
            break;
        case 167:
            deactivate_dd("#sted-l-accumulation");
            $("#sted-laser").slider("value", 0);
            break;
        case 168:
            if (rasterEffect != undefined) cancelAnimationFrame(rasterEffect);
            draw_single(sted_ctx_l, sprites[103][1]);
            deactivate_round_btn("#sted-capture-btn");
            reset_dd("#sted-l-accumulation", 2, 1);
            break;
        case 169:
            draw_single(sted_ctx_l, sprites[103][1]);
            break;
        case 170:
            deactivate_slider("#sted-laser");
            break;
        case 171:
            if (rasterEffect != undefined) cancelAnimationFrame(rasterEffect);
            draw_single(sted_ctx_l, sprites[103][2]);
            deactivate_round_btn("#sted-capture-btn");
            $("#sted-laser").slider("value", 10);
            break;
        case 172:
            draw_single(sted_ctx_l, sprites[103][2]);
            deactivate_round_btn("#sted-autoscale-btn");
            break;
        case 173:
            draw_single(sted_ctx_l, sprites[103][3]);
            break;
        case 174:
            $("#sted-autoscale-btn").toggleClass("current-control", false);
            $("#sted-autoscale-btn").prop('disabled', "true");
            $("#sted-autoscale-btn").css("cursor", "not-allowed");
            break;
        case 175:
            draw_single(sted_ctx_l, sprites[103][11]);
            $("#sted-autoscale-btn").toggleClass("controls-btn-active", true);
            deactivate_dd("#sted-l-accumulation");
            activate_round_btn("#sted-autoscale-btn");
            break;
        case 176:
            if (rasterEffect != undefined) cancelAnimationFrame(rasterEffect);
            draw_single(sted_ctx_l, sprites[103][3]);
            reset_dd("#sted-l-accumulation", 3, 2);
            reset_dd("#sted-l-accumulation", 1, 2);
            deactivate_round_btn("#sted-capture-btn");
            break;
        case 177:
            draw_single(sted_ctx_l, sprites[103][3]);
            break;
        case 178:
            deactivate_round_btn("#sted-deconvolution-btn");
            break;
        case 179:
            draw_single(sted_ctx_l, sprites[103][4]);
            deactivate_round_btn("#sted-deconvolution-btn");
            activate_round_btn("#sted-deconvolution-btn");
            break;
        case 180:
            deactivate_dd("#sted-look-up");
            break;
        case 181:
            reset_dd("#sted-look-up", 2, 1);
            draw_single(sted_ctx_l, sprites[103][8]);
            break;
        case 182:
            break;
        case 183:
            break;
        case 184:
            $("#sted-deconvolution-btn").toggleClass("current-control", false);
            $("#sted-deconvolution-btn").toggleClass("controls-btn-active", true);
            $("#sted-deconvolution-btn").prop('disabled', "true");
            $("#sted-deconvolution-btn").css("cursor", "not-allowed");
            break;
        case 185:
            deactivate_slider("#sted-channel-1-laser");
            $("#sted-channel-1-laser").slider("value", 12);
            deactivate_round_btn("#sted-capture-btn");
            deactivate_round_btn("#sted-autoscale-btn");
            $("#sted-deconvolution-btn").toggleClass("controls-btn-active", true);
            $("#sted-deconvolution-btn").prop('value', "on");
            autoscale_bool = 0;
            draw_single(sted_ctx_l, sprites[103][24]);
            break;
        case 186:
            $("#sted-channel-1-laser").slider("value", 12);
            deactivate_dd("#sted-l-accumulation");
            break;
        case 187:
            reset_dd("#sted-l-accumulation", 2, 3);
            break;
        case 188:
            draw_single(sted_ctx_l, sprites[103][19]);
            deactivate_round_btn("#sted-autoscale-btn");
            autoscale_bool = 0;
            freeMode_imgs();

            break;
        case 189:
            autoscale_bool = 0;
            $("#sted-channel-1-laser").slider("value", 2);
            deactivate_slider("#sted-channel-1-laser");
            break;
        case 190:
            $("#sted-channel-1-laser").slider("value", 2);
            stedExc = 0;
            break;
        case 191:
            draw_single(sted_ctx_l, sprites[103][60]);
            deactivate_round_btn("#sted-autoscale-btn");
            autoscale_bool = 0;
            freeMode_imgs();
            break;
        case 192:
            deactivate_slider("#sted-channel-1-laser");
            $("#sted-autoscale-btn").toggleClass("controls-btn-active", true);
            $("#sted-autoscale-btn").prop('value', "on");
            autoscale_bool = 0;
            break;
        case 193:
            $("#sted-channel-1-laser").slider("value", 12);
            break;
        case 194:
            draw_single(sted_ctx_l, sprites[103][19]);
            inactive_live_btn("#sted-autoscale-btn");
            deactivate_round_btn("#sted-autoscale-btn");
            autoscale_bool = 0;
            freeMode_imgs();
            break;
        case 195:
            autoscale_bool = 0;
            draw_single(sted_ctx_l, sprites[103][64]);
            break;
        case 196:
            break;
        case 197:
            $("#sted-channel-1-laser").slider("value", 30);
            deactivate_slider("#sted-channel-1-laser");
            break;
        case 198:
            $("#sted-laser").slider("value", 35);
            $("#sted-channel-1-laser").slider("value", 30);
            deactivate_slider("#sted-laser");
            break;
        case 199:
            $("#sted-laser").slider("value", 35);
            deactivate_round_btn("#sted-capture-btn");
            break;
        case 200:
            draw_single(sted_ctx_l, sprites[103][64]);
            deactivate_round_btn("#sted-autoscale-btn");
            autoscale_bool = 0;
            freeMode_imgs();
            break;
        case 201:
            autoscale_bool = 0;
            draw_single(sted_ctx_l, sprites[103][63]);
            deactivate_round_btn("#sted-capture-btn");
            $("#sted-autoscale-btn").toggleClass("controls-btn-active", true);
            $("#sted-autoscale-btn").prop('disabled', "true");
            $("#sted-autoscale-btn").css("cursor", "not-allowed");
            $("#sted-autoscale-btn").prop('value', "on");
            $(".current-control").toggleClass("current-control", false);
            $("#sted-channel-1-laser").slider("value", 12);
            deactivate_slider("#sted-channel-1-laser");
            $("#sted-laser").slider("value", 100);
            deactivate_slider("#sted-laser");
            reset_dd("#sted-look-up", 2, 2);
            deactivate_dd("#sted-look-up");
            reset_dd("#sted-l-accumulation", 2, 2);
            deactivate_dd("#sted-l-accumulation");
            stedExc = 1;
            stedLaser = 3;
            autoscale_bool = 0;
            LUT_bool = 1;
            Laccum_bool = 0;
            break;
        case 203:
            extract_dic_polar();
            deactivate_round_btn("#bf-insert-btn3");
            deactivate_round_btn("#bf-insert-btn4");
            $("#bf-insert-btn3").toggleClass("controls-btn-active", false);
            $("#bf-insert-btn3").val("off");
            $("#bf-insert-btn4").toggleClass("controls-btn-active", false);
            $("#bf-insert-btn4").val("off");
            break;
        case 204:
            extract_dic_polar();
            deactivate_sqr_btn("#10x-btn");
            $("#bf-insert-btn3").prop('disabled', false);
            $("#bf-insert-btn3").toggleClass("controls-btn-active", false);
            $("#bf-insert-btn3").val("off");
            $("#bf-insert-btn4").prop('disabled', false);
            $("#bf-insert-btn4").toggleClass("controls-btn-active", false);
            $("#bf-insert-btn4").val("off");
            break;
        case 205:
            deactivate_round_btn("#bf-insert-btn1");
            dic_phase_ctx.clearRect(0, 0, w_h, w_h);
            deactivate_sqr_btn("#10x-btn");
            $("#10x-btn").css("cursor", "pointer");
            break;
        case 206:
            extract_dic_10();
            deactivate_slider("#bf-lintensity");
            $("#bf-insert-btn1").prop('disabled', false);
            $("#bf-insert-btn1").toggleClass("controls-btn-active", false);
            $("#bf-insert-btn1").val("off");
            modes_bright_val = 25;
            $("#bf-lintensity").slider("value", modes_bright_val);
            modes_set_img_filters();
            break;
        case 207:
            deactivate_slider("#bf-focus1");
            modes_bright_val = 25;
            $("#bf-lintensity").slider("value", modes_bright_val);
            dic_phase_focus_val = 52;
            $("#bf-focus1").slider("value", dic_phase_focus_val);
            modes_set_img_filters();
            break;
        case 208:
            deactivate_slider("#bf-moveslide");
            modes_bright_val = modes_storaged_bright_val.step_208;
            $("#bf-lintensity").slider("value", modes_bright_val);
            dic_phase_focus_val = 52;
            $("#bf-focus1").slider("value", dic_phase_focus_val);
            modes_set_img_filters();
            break;
        case 209:
            deactivate_sqr_btn("#40x-btn");
            $("#40x-btn").css("cursor", "not-allowed");
            $("#bf-moveslide").slider("value", 27);
            current_dic = dic_2;
            modes_bright_val = modes_storaged_bright_val.step_209;
            $("#bf-lintensity").slider("value", modes_bright_val);
            modes_set_img_filters();
            break;
        case 210:
            $("#10x-btn").toggleClass("btn-active", true);
            $("#10x-btn").toggleClass("btn-disabled", false);
            $("#10x-btn").val("on");
            deactivate_round_btn("#bf-insert-btn2");
            deactivate_sqr_btn("#40x-btn");
            $("#40x-btn").css("cursor", "pointer");
            $("#bf-insert-btn2").css("cursor", "not-allowed");
            dic_max_bright = 130;
            dic_true_bright = 37;
            modes_bright_val = modes_storaged_bright_val.step_210;
            $("#bf-lintensity").slider("value", modes_bright_val);
            dic_true_focus = 63;
            current_dic = dic_rotation1[1];
            $("#bf-moveslide").slider("value", dic_rotation1[0]);
            modes_set_img_filters();
            break;
        case 211:
            insert_dic_10();
            extract_dic_40();
            $("#bf-insert-btn2").prop('disabled', true);
            $("#bf-insert-btn1").toggleClass("controls-btn-active", true);
            $("#bf-insert-btn1").val("on");
            $($("#bf-insert-btn1").parent("div")).toggleClass("div-disabled", false);

            $("#bf-insert-btn2").prop('disabled', false);
            $("#bf-insert-btn2").toggleClass("controls-btn-active", false);
            $("#bf-insert-btn2").val("off");
            current_dic = dic_23;
            modes_bright_val = modes_storaged_bright_val.step_211;
            $("#bf-lintensity").slider("value", modes_bright_val);
            $("#bf-lintensity").toggleClass("current-slider", false);
            modes_set_img_filters();
            break;
        case 212:
            deactivate_slider("#bf-focus1");
            modes_bright_val = modes_storaged_bright_val.step_212;
            $("#bf-lintensity").slider("value", modes_bright_val);
            dic_phase_focus_val = 63;
            $("#bf-focus1").slider("value", dic_phase_focus_val);
            modes_set_img_filters();
            break;
        case 213:
            deactivate_slider("#bf-moveslide");
            modes_bright_val = modes_storaged_bright_val.step_213;
            $("#bf-lintensity").slider("value", modes_bright_val);
            dic_phase_focus_val = 63;
            $("#bf-focus1").slider("value", dic_phase_focus_val);
            modes_set_img_filters();
            break;
        case 214:
            deactivate_sqr_btn("#imgsoft-btn");
            current_dic = dic_24;
            $("#bf-moveslide").slider("value", 72);
            modes_bright_val = modes_storaged_bright_val.step_214;
            $("#bf-lintensity").slider("value", modes_bright_val);
            modes_set_img_filters();
            break;
        case 215:
            popup_exposure_bright_val = 0;
            activate_slider("#bf-lintensity");
            $("#bf-lintensity").toggleClass("current-slider", false);
            $("#exposure").slider("value", dic_max_exposure);
            $("#imaging-modal").toggleClass("totally-hidden", true);
            $("#imgsoft-btn").css("cursor", "pointer");
            $("#imgsoft-btn").prop('value', "off");
            $("#imgsoft-btn").toggleClass("btn-active", false);
            modes_set_img_filters();
            break;
        case 217:
            deactivate_sqr_btn("#10x-btn");
            break;
        case 218:
            deactivate_sqr_btn("#10x-btn");
            $("#10x-btn").css("cursor", "pointer");
            dic_phase_ctx.clearRect(0, 0, w_h, w_h);
            deactivate_slider("#bf-lintensity");
            modes_bright_val = 25;
            $("#bf-lintensity").slider("value", modes_bright_val);
            break;
        case 219:
            deactivate_slider("#bf-focus1");
            modes_bright_val = 25;
            $("#bf-lintensity").slider("value", modes_bright_val);
            dic_phase_focus_val = 52;
            $("#bf-focus1").slider("value", dic_phase_focus_val);
            modes_set_img_filters();
            break;
        case 220:
            deactivate_round_btn("#bf-insert-btn1");
            modes_bright_val = modes_storaged_bright_val.step_220;
            $("#bf-lintensity").slider("value", modes_bright_val);
            dic_phase_focus_val = 52;
            $("#bf-focus1").slider("value", dic_phase_focus_val);
            modes_set_img_filters();
            $("#bf-insert-btn1").css("cursor", "not-allowed");
            break;
        case 221:
            deactivate_sqr_btn("#eyepiece-btn");
            $("#bf-insert-btn1").prop('disabled', false);
            $("#bf-insert-btn1").toggleClass("controls-btn-active", false);
            $("#bf-insert-btn1").val("off");
            modes_bright_val = modes_storaged_bright_val.step_221;
            $("#bf-lintensity").slider("value", modes_bright_val);
            modes_set_img_filters();
            break;
        case 222:
            $("#eyepiece-btn").css("cursor", "pointer");
            $("#eyepiece-btn").prop('value', "off");
            $("#eyepiece-btn").html("REMOVE");
            $("#eyepiece-btn").toggleClass("btn-active", false);
            activate_slider("#bf-lintensity");
            $("#bf-lintensity").toggleClass("current-slider", false);
            current_dic = phase_1;
            modes_bright_val = modes_storaged_bright_val.step_222;
            $("#bf-lintensity").slider("value", modes_bright_val);
            modes_set_img_filters();
            deactivate_round_btn("#bf-insert-btn4");
            $("#bf-insert-btn4").toggleClass("controls-btn-active", false);
            $("#bf-insert-btn4").val("off");
            $("#bf-insert-btn4").css("cursor", "not-allowed");
            break;
        case 223:
            deactivate_slider("#bf-cfocus");
            $("#imaging-btn").trigger("click");
            $("#bf-insert-btn4").css("cursor", "pointer");
            $("#bf-insert-btn4").prop('disabled', false);
            $("#bf-insert-btn4").toggleClass("controls-btn-active", false);
            $("#bf-insert-btn4").val("off");
            break;
        case 224:
            $("#condenserleft-div").toggleClass("current-control", false);
            phase_ring_in_focus = 55;
            $("#bf-cfocus").slider("value", 30);
            rings_incrementX = 0;
            rings_incrementY = 0;
            deactivate_condenserPos();
            break;
        case 225:
            $("#bf-insert-btn4").toggleClass("current-control", false);
            $("#bf-insert-btn4").css("cursor", "not-allowed");
            $("#bf-insert-btn4").prop('disabled', true);
            $("#bf-insert-btn4").toggleClass("controls-btn-active", true);
            $("#bf-insert-btn4").val("on");
            break;
        case 226:
            $("#eyepiece-btn").toggleClass("current-control", false);
            $("#eyepiece-btn").prop('disabled', "true");
            $("#eyepiece-btn").css("cursor", "not-allowed");
            $("#bf-insert-btn4").css("cursor", "pointer");
            $("#bf-insert-btn4").prop('disabled', false);
            $("#bf-insert-btn4").toggleClass("controls-btn-active", false);
            $("#bf-insert-btn4").val("on");
            phase_rings(undefined, undefined, 0);
            break;
        case 227:
            $("#eyepiece-btn").css("cursor", "pointer");
            $("#eyepiece-btn").prop('value', "on");
            $("#eyepiece-btn").html("REPLACE");
            $("#condenser-btn").trigger("click");
            break;
        case 228:
            deactivate_sqr_btn("#40x-btn");
            $("#40x-btn").css("cursor", "not-allowed");
            modes_bright_val = 15;
            $("#bf-lintensity").slider("value", modes_bright_val);
            modes_set_img_filters();
            break;
        case 229:
            $("#10x-btn").toggleClass("btn-active", true);
            $("#10x-btn").toggleClass("btn-disabled", false);
            $("#10x-btn").val("on");
            deactivate_sqr_btn("#40x-btn");
            $("#40x-btn").css("cursor", "pointer");
            // dic_max_bright = 130;
            deactivate_slider("#bf-focus1");
            dic_true_bright = 37;
            modes_bright_val = modes_storaged_bright_val.step_229;
            $("#bf-lintensity").toggleClass("current-slider", false);
            $("#bf-lintensity").slider("value", modes_bright_val);
            dic_true_focus = 63;
            current_dic = phase_2;
            modes_set_img_filters();
            break;
        case 230:
            deactivate_slider("#bf-focus1");
            modes_bright_val = modes_storaged_bright_val.step_230;
            $("#bf-lintensity").slider("value", modes_bright_val);
            modes_set_img_filters();
            break;
        case 231:
            $("#10x-btn").toggleClass("btn-active", true);
            $("#10x-btn").toggleClass("btn-disabled", false);
            $("#10x-btn").val("on");
            deactivate_round_btn("#bf-insert-btn2");
            modes_bright_val = modes_storaged_bright_val.step_231;
            $("#bf-lintensity").slider("value", modes_bright_val);
            dic_phase_focus_val = 52;
            $("#bf-focus1").slider("value", dic_phase_focus_val);
            modes_set_img_filters();
            break;
        case 232:
            deactivate_sqr_btn("#eyepiece-btn");
            insert_dic_10();
            extract_dic_40();
            $("#bf-insert-btn2").prop('disabled', true);
            $("#bf-insert-btn1").toggleClass("controls-btn-active", true);
            $("#bf-insert-btn1").val("on");
            $($("#bf-insert-btn1").parent("div")).toggleClass("div-disabled", false);

            $("#bf-insert-btn2").prop('disabled', false);
            $("#bf-insert-btn2").toggleClass("controls-btn-active", false);
            $("#bf-insert-btn2").val("off");
            current_dic = phase_3;
            modes_bright_val = modes_storaged_bright_val.step_232;
            $("#bf-lintensity").slider("value", modes_bright_val);
            $("#bf-lintensity").toggleClass("current-slider", false);
            modes_set_img_filters();
            break;
        case 233:
            $("#eyepiece-btn").css("cursor", "pointer");
            $("#eyepiece-btn").prop('value', "off");
            $("#eyepiece-btn").html("REMOVE");
            $("#eyepiece-btn").toggleClass("btn-active", false);
            activate_slider("#bf-lintensity");
            $("#bf-lintensity").toggleClass("current-slider", false);
            current_dic = phase_1;
            modes_bright_val = modes_storaged_bright_val.step_233;
            $("#bf-lintensity").slider("value", modes_bright_val);
            modes_set_img_filters();
            deactivate_round_btn("#bf-insert-btn4");
            $("#bf-insert-btn4").toggleClass("controls-btn-active", false);
            $("#bf-insert-btn4").val("off");
            $("#bf-insert-btn4").css("cursor", "not-allowed");
            break;
        case 234:
            deactivate_slider("#bf-cfocus");
            $("#imaging-btn").trigger("click");
            $("#bf-insert-btn4").css("cursor", "pointer");
            $("#bf-insert-btn4").prop('disabled', false);
            $("#bf-insert-btn4").toggleClass("controls-btn-active", false);
            $("#bf-insert-btn4").val("off");
            break;
        case 235:
            $("#condenserleft-div").toggleClass("current-control", false);
            $("#bf-cfocus").slider("value", 55);
            rings_incrementX = 0;
            rings_incrementY = 0;
            deactivate_condenserPos();
            break;
        case 236:
            $("#bf-insert-btn4").toggleClass("current-control", false);
            $("#bf-insert-btn4").css("cursor", "not-allowed");
            $("#bf-insert-btn4").prop('disabled', true);
            $("#bf-insert-btn4").toggleClass("controls-btn-active", true);
            $("#bf-insert-btn4").val("on");
            break;
        case 237:
            $("#eyepiece-btn").toggleClass("current-control", false);
            $("#eyepiece-btn").prop('disabled', "true");
            $("#eyepiece-btn").css("cursor", "not-allowed");
            $("#bf-insert-btn4").css("cursor", "pointer");
            $("#bf-insert-btn4").prop('disabled', false);
            $("#bf-insert-btn4").toggleClass("controls-btn-active", false);
            $("#bf-insert-btn4").val("on");
            phase_rings(undefined, undefined, 0);
            break;
        case 238:
            deactivate_sqr_btn("#imgsoft-btn");
            $("#eyepiece-btn").css("cursor", "pointer");
            $("#eyepiece-btn").prop('value', "on");
            $("#eyepiece-btn").html("REPLACE");
            $("#condenser-btn").trigger("click");
            break;
        case 239:
            popup_exposure_bright_val = 0;
            deactivate_sqr_btn("#40x-btn");
            activate_slider("#bf-lintensity");
            $("#bf-lintensity").toggleClass("current-slider", false);
            $("#imaging-modal").toggleClass("totally-hidden", true);
            $("#40x-btn").css("cursor", "not-allowed");
            $("#exposure").slider("value", dic_max_exposure);
            $("#imgsoft-btn").css("cursor", "pointer");
            $("#imgsoft-btn").prop('value', "off");
            $("#imgsoft-btn").toggleClass("btn-active", false);
            modes_set_img_filters();
            break;
        case 240:
            break;
        case 241:
            deactivate_sqr_btn("#10x-btn");
            break;
        case 242:
            deactivate_sqr_btn("#10x-btn");
            $("#10x-btn").css("cursor", "pointer");
            dic_phase_ctx.clearRect(0, 0, w_h, w_h);
            deactivate_slider("#bf-lintensity");
            modes_bright_val = 20;
            $("#bf-lintensity").slider("value", modes_bright_val);
            break;
        case 243:
            deactivate_slider("#bf-focus1");
            modes_bright_val = 20;
            $("#bf-lintensity").slider("value", modes_bright_val);
            dic_phase_focus_val = 10;
            $("#bf-focus1").slider("value", dic_phase_focus_val);
            modes_set_img_filters();
            break;
        case 244:
            deactivate_round_btn("#bf-insert-btn3");
            $("#info-txt-modal").toggleClass("totally-hidden", true);
            modes_bright_val = modes_storaged_bright_val.step_244;
            $("#bf-lintensity").slider("value", modes_bright_val);
            dic_phase_focus_val = 10;
            $("#bf-focus1").slider("value", dic_phase_focus_val);
            modes_set_img_filters();
            break;
        case 245:
            deactivate_slider("#bf-moveslide");
            $("#bf-insert-btn3").prop('disabled', false);
            $("#bf-insert-btn3").toggleClass("controls-btn-active", false);
            $("#bf-insert-btn3").val("off");
            $("#bf-moveslide").slider("value", 0);
            polar_rock_bool ? current_dic = polar_rock_1 : current_dic = polar_cell_1;
            modes_bright_val = modes_storaged_bright_val.step_245;
            $("#bf-lintensity").slider("value", modes_bright_val);
            modes_set_img_filters();
            extract_dic_polar();
            break;
        case 246:
            deactivate_sqr_btn("#imgsoft-btn");
            $("#bf-moveslide").slider("value", 0);
            modes_bright_val = modes_storaged_bright_val.step_246;
            $("#bf-lintensity").slider("value", modes_bright_val);
            modes_set_img_filters();
            break;
        case 247:
            popup_exposure_bright_val = 0;
            activate_slider("#bf-lintensity");
            $("#bf-lintensity").toggleClass("current-slider", false);
            $("#imaging-modal").toggleClass("totally-hidden", true);
            $("#exposure").slider("value", dic_max_exposure);
            $("#imgsoft-btn").css("cursor", "pointer");
            $("#imgsoft-btn").prop('value', "off");
            $("#imgsoft-btn").toggleClass("btn-active", false);
            modes_set_img_filters();
            break;
        case 248:
            $("#sample-plate").toggleClass("totally-hidden", true);
            $("#polar-samples").toggleClass("totally-hidden", true);
            polar_rock_bool ? $(".polar-cell-sample").toggleClass("totally-hidden", true) : $(".polar-rock-sample").toggleClass("totally-hidden", true);
            break;






        case 250:
            deactivate_sqr_btn("#10x-btn");
            break;
        case 251:
            deactivate_sqr_btn("#10x-btn");
            $("#10x-btn").css("cursor", "pointer");
            dic_phase_ctx.clearRect(0, 0, w_h, w_h);
            deactivate_slider("#bf-lintensity");
            modes_bright_val = 75;
            $("#bf-lintensity").slider("value", modes_bright_val);
            break;
        case 252:
            deactivate_slider("#bf-focus1");
            modes_bright_val = 75;
            $("#bf-lintensity").slider("value", modes_bright_val);
            dic_phase_focus_val = 52;
            $("#bf-focus1").slider("value", dic_phase_focus_val);
            modes_set_img_filters();
            break;
        case 253:
            deactivate_round_btn("#bf-insert-btn2");
            modes_bright_val = modes_storaged_bright_val.step_253;
            $("#bf-lintensity").slider("value", modes_bright_val);
            dic_phase_focus_val = 52;
            $("#bf-focus1").slider("value", dic_phase_focus_val);
            modes_set_img_filters();
            $("#bf-insert-btn2").css("cursor", "not-allowed");
            break;
        case 254:
            deactivate_sqr_btn("#eyepiece-btn");
            $("#bf-insert-btn2").prop('disabled', false);
            $("#bf-insert-btn2").toggleClass("controls-btn-active", false);
            $("#bf-insert-btn2").val("off");
            modes_bright_val = modes_storaged_bright_val.step_254;
            $("#bf-lintensity").slider("value", modes_bright_val);
            modes_set_img_filters();
            break;
        case 255:
            $("#eyepiece-btn").css("cursor", "pointer");
            $("#eyepiece-btn").prop('value', "off");
            $("#eyepiece-btn").html("REMOVE");
            $("#eyepiece-btn").toggleClass("btn-active", false);
            activate_slider("#bf-lintensity");
            $("#bf-lintensity").toggleClass("current-slider", false);
            current_dic = dark_1;
            modes_bright_val = modes_storaged_bright_val.step_255;
            $("#bf-lintensity").slider("value", modes_bright_val);
            modes_set_img_filters();
            deactivate_round_btn("#bf-insert-btn4");
            $("#bf-insert-btn4").toggleClass("controls-btn-active", false);
            $("#bf-insert-btn4").val("off");
            $("#bf-insert-btn4").css("cursor", "not-allowed");
            break;
        case 256:
            deactivate_slider("#bf-cfocus");
            $("#imaging-btn").trigger("click");
            $("#bf-insert-btn4").css("cursor", "pointer");
            $("#bf-insert-btn4").prop('disabled', false);
            $("#bf-insert-btn4").toggleClass("controls-btn-active", false);
            $("#bf-insert-btn4").val("off");
            break;
        case 257:
            $("#condenserleft-div").toggleClass("current-control", false);
            phase_ring_in_focus = 55;
            $("#bf-cfocus").slider("value", 30);
            rings_incrementX = 0;
            rings_incrementY = 0;
            deactivate_condenserPos();
            break;
        case 258:
            rings_incrementX = 0;
            rings_incrementY = 0;
            $("#bf-insert-btn4").toggleClass("current-control", false);
            $("#bf-insert-btn4").css("cursor", "not-allowed");
            $("#bf-insert-btn4").prop('disabled', true);
            $("#bf-insert-btn4").toggleClass("controls-btn-active", true);
            $("#bf-insert-btn4").val("on");
            break;
        case 259:
            $("#eyepiece-btn").toggleClass("current-control", false);
            $("#eyepiece-btn").prop('disabled', "true");
            $("#eyepiece-btn").css("cursor", "not-allowed");
            $("#bf-insert-btn4").css("cursor", "pointer");
            $("#bf-insert-btn4").prop('disabled', false);
            $("#bf-insert-btn4").toggleClass("controls-btn-active", false);
            $("#bf-insert-btn4").val("on");
            phase_rings(undefined, undefined, 0);
            break;
        case 260:
            $("#eyepiece-btn").css("cursor", "pointer");
            $("#eyepiece-btn").prop('value', "on");
            $("#eyepiece-btn").html("REPLACE");
            $("#condenser-btn").trigger("click");
            break;
        case 261:
            deactivate_sqr_btn("#imgsoft-btn");
            modes_bright_val = 37;
            $("#bf-lintensity").slider("value", modes_bright_val);
            modes_set_img_filters();
            break;
        case 262:
            popup_exposure_bright_val = 0;
            deactivate_sqr_btn("#40x-btn");
            modes_bright_val = modes_storaged_bright_val.step_262;
            $("#bf-lintensity").slider("value", (modes_bright_val * 2) / 3);
            // activate_slider("#bf-lintensity");
            // $("#bf-lintensity").toggleClass("current-slider", false);
            $("#imaging-modal").toggleClass("totally-hidden", true);
            $("#40x-btn").css("cursor", "not-allowed");
            $("#exposure").slider("value", dic_max_exposure);
            $("#imgsoft-btn").css("cursor", "pointer");
            $("#imgsoft-btn").prop('value', "off");
            $("#imgsoft-btn").toggleClass("btn-active", false);
            modes_set_img_filters();
            break;
        case 263:
            popup_exposure_bright_val = 0;
            deactivate_sqr_btn("#40x-btn");
            $("#40x-btn").css("cursor", "not-allowed");
            $("#imaging-modal").toggleClass("totally-hidden", false);
            $("#imgsoft-btn").prop('value', "off");
            $("#imgsoft-btn").toggleClass("btn-active", true);
            modes_set_img_filters();
            break;
        case 264:
            $("#10x-btn").toggleClass("btn-active", true);
            $("#10x-btn").toggleClass("btn-disabled", false);
            $("#10x-btn").val("on");
            deactivate_sqr_btn("#40x-btn");
            $("#40x-btn").css("cursor", "pointer");
            deactivate_slider("#bf-focus1");
            dic_max_bright = 130;
            $("#bf-lintensity").toggleClass("current-slider", false);
            modes_bright_val = modes_storaged_bright_val.step_264;
            $("#bf-lintensity").slider("value", (modes_bright_val * 2) / 3);
            dic_true_focus = 35;
            current_dic = dark_2;
            modes_set_img_filters();
            break;
        case 265:
            deactivate_slider("#bf-focus1");
            modes_bright_val = modes_storaged_bright_val.step_265 *1.5;
            $("#bf-lintensity").slider("value", modes_storaged_bright_val.step_265);
            modes_set_img_filters();
            break;
        case 266:
            $("#10x-btn").toggleClass("btn-active", true);
            $("#10x-btn").toggleClass("btn-disabled", false);
            $("#10x-btn").val("on");
            deactivate_round_btn("#bf-insert-btn3");
            modes_bright_val = modes_storaged_bright_val.step_266;
            $("#bf-lintensity").slider("value", (modes_bright_val * 2) / 3);//THIS IS WHEN THE VALS ARE SETUP FROM A DIFF  THAN THE SLIDER
            dic_phase_focus_val = 52;
            $("#bf-focus1").slider("value", dic_phase_focus_val);
            modes_set_img_filters();
            break;
        case 267:
            deactivate_sqr_btn("#eyepiece-btn");
            $("#bf-insert-btn3").prop('disabled', true);
            $("#bf-insert-btn2").toggleClass("controls-btn-active", true);
            $("#bf-insert-btn2").val("on");
            $($("#bf-insert-btn2").parent("div")).toggleClass("div-disabled", false);

            $("#bf-insert-btn3").prop('disabled', false);
            $("#bf-insert-btn3").toggleClass("controls-btn-active", false);
            $("#bf-insert-btn3").val("off");
            modes_bright_val = modes_storaged_bright_val.step_267;
            $("#bf-lintensity").slider("value",  (modes_bright_val * 2) / 3);
            $("#bf-lintensity").toggleClass("current-slider", false);
            modes_set_img_filters();
            break;
        case 268:
            $("#eyepiece-btn").css("cursor", "pointer");
            $("#eyepiece-btn").prop('value', "off");
            $("#eyepiece-btn").html("REMOVE");
            $("#eyepiece-btn").toggleClass("btn-active", false);
            activate_slider("#bf-lintensity");
            $("#bf-lintensity").toggleClass("current-slider", false);
            current_dic = dark_3;
            modes_bright_val = modes_storaged_bright_val.step_268;
            $("#bf-lintensity").slider("value", (modes_bright_val * 2) / 3);
            modes_set_img_filters();
            deactivate_round_btn("#bf-insert-btn4");
            $("#bf-insert-btn4").toggleClass("controls-btn-active", false);
            $("#bf-insert-btn4").val("off");
            $("#bf-insert-btn4").css("cursor", "not-allowed");
            break;
        case 269:
            deactivate_slider("#bf-cfocus");
            $("#imaging-btn").trigger("click");
            $("#bf-insert-btn4").css("cursor", "pointer");
            $("#bf-insert-btn4").prop('disabled', false);
            $("#bf-insert-btn4").toggleClass("controls-btn-active", false);
            $("#bf-insert-btn4").val("off");
            break;
        case 270:
            $("#condenserleft-div").toggleClass("current-control", false);
            $("#bf-cfocus").slider("value", 55);
            rings_incrementX = 0;
            rings_incrementY = 0;
            deactivate_condenserPos();
            break;
        case 271:
            $("#bf-insert-btn4").toggleClass("current-control", false);
            $("#bf-insert-btn4").css("cursor", "not-allowed");
            $("#bf-insert-btn4").prop('disabled', true);
            $("#bf-insert-btn4").toggleClass("controls-btn-active", true);
            $("#bf-insert-btn4").val("on");
            break;
        case 272:
            $("#eyepiece-btn").toggleClass("current-control", false);
            $("#eyepiece-btn").prop('disabled', "true");
            $("#eyepiece-btn").css("cursor", "not-allowed");
            $("#bf-insert-btn4").css("cursor", "pointer");
            $("#bf-insert-btn4").prop('disabled', false);
            $("#bf-insert-btn4").toggleClass("controls-btn-active", false);
            $("#bf-insert-btn4").val("on");
            phase_rings(undefined, undefined, 0);
            break;
        case 273:
            $("#eyepiece-btn").css("cursor", "pointer");
            $("#eyepiece-btn").prop('value', "on");
            $("#eyepiece-btn").html("REPLACE");
            $("#condenser-btn").trigger("click");
            dic_true_focus = 50;
            break;
        case 274:
            modes_bright_val = 20;
            $("#bf-lintensity").slider("value", modes_bright_val);
            break;
            case 275:
                deactivate_sqr_btn("#imgsoft-btn");
                modes_bright_val = modes_storaged_bright_val.step_275 *1.5;
                $("#bf-lintensity").slider("value", modes_storaged_bright_val.step_275);
                dic_phase_focus_val = 50;
                $("#bf-focus1").slider("value", dic_phase_focus_val);
                modes_set_img_filters();
            break;
        case 276:
            popup_exposure_bright_val = 0;
            activate_slider("#bf-lintensity");
            $("#bf-lintensity").toggleClass("current-slider", false);
            $("#imaging-modal").toggleClass("totally-hidden", true);
            $("#exposure").slider("value", dic_max_exposure);
            $("#imgsoft-btn").css("cursor", "pointer");
            $("#imgsoft-btn").prop('value', "off");
            $("#imgsoft-btn").toggleClass("btn-active", false);
            modes_set_img_filters();
            break;
        case 276:
            break;
        case 277:
            break;
        case 278:
            break;
    }
}
// ======================= END ======================== //

