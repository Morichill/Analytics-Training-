var LFM_step_num = 1;

function next_step() {
    let callback = 'LFM_step_' + LFM_step_num;
    window[callback]()
}

function LFM_step_1() {
    display_instruction();
    $("#bf-moveslide-ranges").toggleClass("totally-hidden", true);
    $("div.mode-item").toggleClass("current-control", false);
    bf_labels();
    reset_all_bf();
    $("#bf").toggleClass("totally-hidden", false);
    $("#confocal").toggleClass("totally-hidden", true);
    $("#sted").toggleClass("totally-hidden", true);
    $("#smlm").toggleClass("totally-hidden", true);
    lightPath.innerHTML = bf_lightpath.replace(/@import[^;]+;/g,'');
    $('.fluorescence-labels').toggleClass('totally-hidden', true);
    $('.polar-labels').toggleClass('totally-hidden', true);
    $('.dark-labels').toggleClass('totally-hidden', true);
    $('.bf-labels').toggleClass('totally-hidden', false);
    $("#polar-samples").remove();
    dragPattern("#bf-dragsample", "649 745", next_step);
    deactivate_sqr_btn("#bf-back-btn");
    LFM_step_num = 3;
    //next 
}

function LFM_step_2() {
}

function LFM_step_3() {
    display_instruction();
    activate_round_btn("#halogen-btn");
    activate_sqr_btn("#bf-back-btn");
    LFM_step_num = 4;
    //next 
}

function LFM_step_4() {
    display_instruction();
    $("#halogen-btn").prop('disabled', true);
    $(".mid-element").toggleClass("totally-hidden", false);
    $(".bf-light-path").toggleClass("totally-hidden", false);
    $("#diaphragm-penta").toggleClass("totally-hidden", false);
    activate_sqr_btn("#10x-btn", "#bf-objectives-label");
    LFM_step_num = 5;
    //next 
}

function LFM_step_5() {
    display_instruction();
    activate_slider("#bf-focus1");
    $("#10x-btn").css("cursor", "not-allowed"); 
    LFM_step_num = 6;
    //next 
}

function LFM_step_6() {
    display_instruction();
    activate_slider("#bf-fdiaphragm");
    LFM_step_num = 7;
    //next 
}

function LFM_step_7() {
    display_instruction();
    activate_slider("#bf-cfocus");
    LFM_step_num = 8;
    //next 
}

function LFM_step_8() {
    display_instruction();
    $("#condenserleft-div").toggleClass("current-control", true);
    deactivate_slider("#bf-fdiaphragm");
    activate_condenserPos();
    LFM_step_num = 9;
    //next 
}

function LFM_step_9() {
    display_instruction();
    $("#condenserleft-div").toggleClass("current-control", false);
    uncentered_diaphg_x = diaphg_x;
    uncentered_diaphg_y = diaphg_y;
    activate_slider("#bf-fdiaphragm");
    LFM_step_num = 10;
    //next 
}

function LFM_step_10() {
    display_instruction();
    deactivate_slider("#bf-fdiaphragm");
    activate_sqr_btn("#eyepiece-btn", "#eyepiece-label");
    $("#eyepiece-btn").css("cursor", "pointer");
    LFM_step_num = 11;
    //next 
}

function LFM_step_11() {
    display_instruction();
    $("#eyepiece-btn").css("cursor", "not-allowed");
    diapragm_pos_fn(-5, -5, 3.99);
    activate_slider("#bf-caperture");
    LFM_step_num = 12;
    //next 
}

function LFM_step_12() {
    display_instruction();
    activate_sqr_btn("#eyepiece-btn", "#eyepiece-label");
    $("#eyepiece-btn").css("cursor", "pointer");
    LFM_step_num = 13;
    //next 
}

function LFM_step_13() {
    display_instruction();
    $("#imaging-btn").click();
    $('#bf-mid-img').removeAttr('src');
    activate_slider("#bf-moveslide");
    LFM_step_num = 14;
    //next 
}

function LFM_step_14() {
    display_instruction();
    activate_sqr_btn("#imgsoft-btn");
    LFM_step_num = 15;
    //next 
}

function LFM_step_15() {
    display_instruction();
    activate_sqr_btn("#white-btn");
    LFM_step_num = 16;
    //next 
}

function LFM_step_16() {
    display_instruction();
    activate_slider("#bf-moveslide");
    LFM_step_num = 17;
    //next 
}

function LFM_step_17() {
    display_instruction();
    set_microimgs_fun(1, 7, "#bf_set02_3");
    activate_slider("#exposure");
    $("#exposure-vals p").toggleClass("label-disabled", false);
    LFM_step_num = 18;
    //next 
}

function LFM_step_18() {
    display_instruction();
    $("#exposure").toggleClass("current-slider", false);
    deactivate_sqr_btn("#40x-btn");
    LFM_step_num = 19;
    //next 
}

function LFM_step_19() {
    display_instruction();
    activate_sqr_btn("#40x-btn");
    LUT_bool = false;
    LFM_step_num = 20;
    //next 
}

function LFM_step_20() {
    display_instruction();
    $("#40x-btn").toggleClass("current-control", false);
    $("#40x-btn").css("cursor", "not-allowed");
    LFM_step_num = 21;
    //next 
}

function LFM_step_21() {
    display_instruction();
    activate_sqr_btn("#imgsoft-btn"); 
    LFM_step_num = 22;
    //next 
}

function LFM_step_22() {
    display_instruction();
    $("#exposure").toggleClass("current-slider", true);
    LFM_step_num = 23;
    //next 
}

function LFM_step_23() {
    display_instruction();
    $("#exposure").toggleClass("current-slider", false);
    LFM_step_num = 24;
    //next 
}

function LFM_step_24() {
    display_instruction();
    $("#bf-mode div:nth-of-type(3)").toggleClass("current-control", true);
    LUT_bool = false;
    LFM_step_num = 25;
    if (!localStorage.getItem('Conf_end')) {
    gtag("event", "level_end", {
        "level_name": "BF mode completed - LFM simulator",
        "success": true
      });
      localStorage.setItem('Conf_end', "completed");
  }
}

function LFM_step_25() {
    display_instruction();
    $("div.mode-item").toggleClass("current-control", false);
    bf_labels();
    reset_all_bf();
    $("#diaphragm-penta").toggleClass("totally-hidden", true);
    $("#bf").toggleClass("totally-hidden", false);
    $("#confocal").toggleClass("totally-hidden", true);
    $("#sted").toggleClass("totally-hidden", true);
    $("#smlm").toggleClass("totally-hidden", true);
    lightPath.innerHTML = bf_lightpath.replace(/@import[^;]+;/g,'');
    $('.bf-labels').toggleClass('totally-hidden', true);
    $('.polar-labels').toggleClass('totally-hidden', true);
    $('.fluorescence-labels').toggleClass('totally-hidden', false);
    activate_round_btn("#mercury-btn");
    LFM_step_num = 26;
}

function LFM_step_26() {
    instruction_step_26 = eval('instruction_step_26_' + rgb_filter);
    display_instruction();
    deactivate_sqr_btn("#lut-btn");
    deactivate_sqr_btn("#bf-capture-btn");
    set_microimgs_fun(rgb_sprite10x, 12, "#" + rgb_filter + "_10x_6");
    set_histogram_fun(rgb_sprite10x_lut, 12, "#" + rgb_filter + "_10x_lut_6");
    $("#fluograph-btn").html("INSERT<br>" + rgb_filter + " FILTER");
    $("#fluograph-modal").toggleClass("totally-hidden", false);
    activate_sqr_btn("#fluograph-btn");
    $("#mercury-btn").prop('disabled', true);
    $(".light-path").toggleClass("totally-hidden", false);
    activate_sqr_btn("#fluograph-btn");
    activate_sqr_btn("#bf-back-btn");
    LFM_step_num = 27;
    //next 
}

function LFM_step_27() {
    display_instruction();
    color_lighpaths_fn();
    $(".mid-element").toggleClass("totally-hidden", false);
    activate_sqr_btn("#imgsoft-btn");
    $("#imaging-btn").click();
    LFM_step_num = 28;
    //next 
}

function LFM_step_28() {
    display_instruction();
    LFM_step_num = 29;
    //next 
}

function LFM_step_29() {
    display_instruction();
    LFM_step_num = 30;
    //next 
}

function LFM_step_30() {
    color_lighpaths_fn();
    $("#exposure").toggleClass("current-slider", false);
    instruction_step_30 = eval('instruction_step_30_' + rgb_filter);
    display_instruction();
    LUT_bool = false;
    LFM_step_num = 31;
    //next 
}

function LFM_step_31() {
    display_instruction();
    $("#overlay10-btns-div button").toggleClass("current-control", false);
    LFM_step_num = 32;
    //next 
}

function LFM_step_32() {
    display_instruction();
    activate_sqr_btn("#imgsoft-btn");
    LFM_step_num = 33;
    //next 
}

function LFM_step_33() {
    display_instruction();
    $("#exposure").toggleClass("current-slider", true);
    LFM_step_num = 34;
    //next 
}

function LFM_step_34() {
    display_instruction();
    LFM_step_num = 35;
    //next 
}

function LFM_step_35() {
    display_instruction();
    activate_sqr_btn("#bf-capture-btn");
    LUT_bool = false;
    LFM_step_num = 36;
    //next 
}

function LFM_step_36() {
    color_lighpaths_fn();
    $("#bf-mode div:nth-of-type(9)").toggleClass("current-control", false);
    $("#exposure").toggleClass("current-slider", false);
    $("#lut-btn").toggleClass("current-control", false);
    $("#bf-capture-btn").toggleClass("current-control", false);
    instruction_step_36 = eval('instruction_step_36_' + rgb_filter);
    display_instruction();
    LFM_step_num = 37;
    //next 
}

function LFM_step_37() {
    display_instruction();
    $("#overlay40-btns-div button").toggleClass("current-control", false);
    $("#bf-mode div:nth-of-type(8)").toggleClass("current-control", true);
    LFM_step_num = 38;
    if (!localStorage.getItem('Conf_end')) {
    gtag("event", "level_end", {
        "level_name": "Fluorescence mode completed - LFM simulator",
        "success": true
      });
      localStorage.setItem('Conf_end', "completed");
  }
}

function LFM_step_38() {
    display_instruction();
    $("div.mode-item").toggleClass("current-control", false);
    $("#activities-btn").trigger("click");
    $("#bf").toggleClass("totally-hidden", true);
    $("#confocal").toggleClass("totally-hidden", false);
    $("#sted").toggleClass("totally-hidden", true);
    $("#smlm").toggleClass("totally-hidden", true);
    activate_sqr_btn("#activities-btn");
    activate_sqr_btn("#lp-btn");
    deactivate_sqr_btn("#modal-back-btn");
    LFM_step_num = 39;
}

function LFM_step_39() {
    LFM_step_num = 39;
    display_instruction();
    $("#channel-3 div.channel-div").toggleClass("current-control", true);
    activate_sqr_btn("#modal-back-btn");
    $("#close-conf-scenarios").trigger("click");
    $('#channel-3-checkbox').css('cursor', 'pointer');
    $("#channel-3-checkbox").prop('disabled', false);
    LFM_step_num = 40;
    //next 
}

function LFM_step_40() {
    display_instruction();
    $("#channel-3 div.channel-div").toggleClass("current-control", false);
    $("#close-conf-scenarios").trigger("click");
    activate_slider("#gain3");
    deactivate_slider("#laser3");
    LFM_step_num = 41;
    //next 
}

function LFM_step_41() {
    display_instruction();
    activate_slider("#laser3");
    deactivate_slider("#gain3");
    deactivate_dd("#pinhole-size");
    LFM_step_num = 42;
    //next 
}

function LFM_step_42() {
    display_instruction();
    deactivate_dd("#image-size");
    $("#pinhole-size-button .ui-selectmenu-text").html("");
    $("#pinhole-size>option:eq(4)").attr("disabled", false);
    $("#pinhole-size").selectmenu("refresh");
    activate_dd("#pinhole-size");
    deactivate_slider("#laser3");
    LFM_step_num = 43;
    //next 
}

function LFM_step_43() {
    display_instruction();
    reset_dd("#image-size", 3);
    activate_dd("#image-size");
    deactivate_dd("#pinhole-size");
    LFM_step_num = 44;
    //next 
}

function LFM_step_44() {
    display_instruction();
    deactivate_round_btn("#live-btn");
    activate_round_btn("#live-btn");
    deactivate_dd("#image-size");
    deactivate_dd("#look-up");
    LFM_step_num = 45;
    //next 
}

function LFM_step_45() {
    display_instruction();
    $("#label-l").html("CHANNEL 3");
    $("#live-btn").prop('disabled', true);
    deactivate_slider("#gain3");
    reset_dd("#look-up", 2);
    activate_dd("#look-up");
    LFM_step_num = 46;
    //next 
}

function LFM_step_46() {
    display_instruction();
    deactivate_dd("#look-up");
    activate_slider("#gain3");
    deactivate_slider("#laser3");
    LFM_step_num = 47;
    //next 
}

function LFM_step_47() {
    display_instruction();
    activate_slider("#laser3");
    deactivate_slider("#gain3");
    LFM_step_num = 48;
    //next 
}

function LFM_step_48() {
    display_instruction();
    activate_slider("#offset3");
    deactivate_slider("#laser3");
    LFM_step_num = 49;
    //next 
}

function LFM_step_49() {
    display_instruction();
    deactivate_slider("#offset3");
    activate_dd("#look-up");
    reset_dd("#look-up", 3, 2);
    LFM_step_num = 50;
    //next 
}

function LFM_step_50() {
    display_instruction();
    deactivate_dd("#look-up");
    active_live_btn();
    reset_dd("#image-size", 3, 3);
    deactivate_dd("#image-size");
    LFM_step_num = 51;
    //next 
}

function LFM_step_51() {
    display_instruction();
    inactive_live_btn();
    reset_dd("#image-size", 2, 3);
    activate_dd("#image-size");
    LFM_step_num = 52;
    if (!localStorage.getItem('Conf_end')) {
    gtag("event", "level_end", {
        "level_name": "Confocal 01 completed - LFM simulator",
        "success": true
      });
      localStorage.setItem('Conf_end', "completed");
  }
}

function LFM_step_52() {
    display_instruction();
    $("#label-l").html("CHANNEL 3");
    $("#close-conf-scenarios").trigger("click");
    deactivate_sqr_btn("#modal-back-btn");
    reset_dd("#objective", 4, 2);
    activate_dd("#objective");
    LFM_step_num = 55;
    if (!localStorage.getItem('Conf_start')) {
    gtag("event", "level_start", {
        "level_name": "Confocal 02 begins - LFM simulator"
    }); 
        localStorage.setItem('Conf_start', "completed");
    }
    localStorage.removeItem('Conf_end');
}

function LFM_step_53() {
    display_instruction();
    LFM_step_num = 54;
    //next 
}

function LFM_step_54() {
    display_instruction();
    LFM_step_num = 55;
    //next 
}

function LFM_step_55() {
    display_instruction();
    activate_sqr_btn("#modal-back-btn");
    deactivate_dd("#objective");
    reset_dd("#image-size", 3, 2);
    activate_dd("#image-size");
    LFM_step_num = 56;
    //next 
}

function LFM_step_56() {
    display_instruction();
    deactivate_dd("#image-size");
    deactivate_round_btn("#live-btn");
    activate_round_btn("#live-btn");
    LFM_step_num = 57;
    //next 
}

function LFM_step_57() {
    display_instruction();
    $("#live-btn").prop('disabled', true);
    $("#zpos-div p").toggleClass("label-disabled", false);
    $("#zpinhole-title").toggleClass("pinhole-title-disabled", false);
    activate_slider("#zpos")
    LFM_step_num = 58;
    //next 
}

function LFM_step_58() {
    display_instruction();
    deactivate_slider("#zpos")
    activate_dd("#look-up");
    reset_dd("#look-up", 2, 3);
    LFM_step_num = 59;
    //next 
}

function LFM_step_59() {
    display_instruction();
    activate_slider("#gain3");
    deactivate_dd("#look-up");
    LFM_step_num = 60;
    //next 
}

function LFM_step_60() {
    display_instruction();
    activate_slider("#laser3");
    deactivate_slider("#gain3");
    LFM_step_num = 61;
    //next 
}

function LFM_step_61() {
    display_instruction();
    activate_slider("#offset3");
    deactivate_slider("#laser3");
    LFM_step_num = 62;
    //next 
}

function LFM_step_62() {
    display_instruction();
    activate_dd("#look-up");
    deactivate_slider("#offset3");
    reset_dd("#look-up", 3, 2);
    activate_dd("#look-up");
    LFM_step_num = 63;
    //next 
}

function LFM_step_63() {
    display_instruction();
    deactivate_dd("#look-up");
    active_live_btn();
    reset_dd("#image-size", 3, 3);
    deactivate_dd("#image-size");
    LFM_step_num = 64;
    //next 
}

function LFM_step_64() {
    display_instruction();
    inactive_live_btn();
    reset_dd("#image-size", 2, 3);
    activate_dd("#image-size");
    LFM_step_num = 65;
    if (!localStorage.getItem('Conf_end')) {
    gtag("event", "level_end", {
        "level_name": "Confocal 02 completed - LFM simulator",
        "success": true
      });
      localStorage.setItem('Conf_end', "completed");
  }
}

function LFM_step_65() {
    display_instruction();
    $("#label-l").html("CHANNEL 3");
    deactivate_sqr_btn("#modal-back-btn");
    $("#close-conf-scenarios").trigger("click");
    reset_dd("#image-size", 3, 2);
    activate_dd("#image-size");
    LFM_step_num = 66;
    if (!localStorage.getItem('Conf_start')) {
    gtag("event", "level_start", {
        "level_name": "Confocal 03 begins - LFM simulator"
    }); 
        localStorage.setItem('Conf_start', "completed");
    }
    localStorage.removeItem('Conf_end');
}

function LFM_step_66() {
    display_instruction();
    activate_sqr_btn("#modal-back-btn");
    $("#live-btn").prop('disabled', true);
    activate_dd("#look-up");
    reset_dd("#look-up", 2, 3);
    LFM_step_num = 67;
    //next 
}

function LFM_step_67() {
    display_instruction();
    deactivate_dd("#look-up");
    active_live_btn();
    LFM_step_num = 68;
    //next 
}

function LFM_step_68() {
    display_instruction();
    inactive_live_btn();
    activate_round_btn("#capture-btn");
    deactivate_dd("#pinhole-size");
    LFM_step_num = 69;
    //next 
}

function LFM_step_69() {
    display_instruction();
    reset_dd("#pinhole-size", 0, 4);
    activate_dd("#pinhole-size");
    LFM_step_num = 70;
    //next 
}

function LFM_step_70() {
    display_instruction();
    deactivate_dd("#pinhole-size");
    activate_round_btn("#capture-btn");
    LFM_step_num = 71;
    //next 
}

function LFM_step_71() {
    LFM_step_num = 72;
    if (rasterEffect != undefined) cancelAnimationFrame(rasterEffect);
    next_step();
    //next 
}

function LFM_step_72() {
    display_instruction();
    reset_dd("#pinhole-size", 7, 8);
    activate_dd("#pinhole-size");
    LFM_step_num = 73;
    //next 
}

function LFM_step_73() {
    display_instruction();
    $("#pinhole01-modal").toggleClass("totally-hidden", true);
    deactivate_dd("#pinhole-size");
    activate_round_btn("#capture-btn");
    LFM_step_num = 74;
    //next 
}

function LFM_step_74() {
    display_instruction();
    $("#label-r").html("PINHOLE = 0.4 AU (closed)");
    reset_dd("#look-up", 3, 2);
    activate_dd("#look-up");
    LFM_step_num = 75;
    if (!localStorage.getItem('Conf_end')) {
    gtag("event", "level_end", {
        "level_name": "Confocal 03 completed - LFM simulator",
        "success": true
      });
      localStorage.setItem('Conf_end', "completed");
  }
}

function LFM_step_75() {
    $("#pinhole02-modal").toggleClass("totally-hidden", true);
    $("#label-l").html("CHANNEL 3");
    $("#label-r").html("");
    display_instruction();
    reset_dd("#pinhole-size", 4, 1);
    activate_dd("#pinhole-size");
    reset_dd("#pixel-dwell", 2, 2);
    $("#close-conf-scenarios").trigger("click");
    deactivate_sqr_btn("#modal-back-btn");
    LFM_step_num = 76;
    if (!localStorage.getItem('Conf_start')) {
    gtag("event", "level_start", {
        "level_name": "Confocal 04 begins - LFM simulator"
    }); 
        localStorage.setItem('Conf_start', "completed");
    }
    localStorage.removeItem('Conf_end');
}

function LFM_step_76() {
    display_instruction();
    reset_dd("#pixel-dwell", 2, 2);
    deactivate_dd("#pixel-dwell");
    activate_sqr_btn("#modal-back-btn");
    deactivate_dd("#pinhole-size");
    activate_round_btn("#capture-btn");
    LFM_step_num = 77;
    //next 
}

function LFM_step_77() {
    display_instruction();
    $("#conf-txt-modal").toggleClass("totally-hidden", true);
    reset_dd("#pixel-dwell", 1, 2);
    activate_dd("#pixel-dwell");
    deactivate_dd("#pinhole-size");
    LFM_step_num = 78;
    //next 
}

function LFM_step_78() {
    display_instruction();
    reset_dd("#look-up", 2, 3);
    activate_dd("#look-up");
    deactivate_dd("#pixel-dwell");
    LFM_step_num = 79;
    //next 
}

function LFM_step_79() {
    display_instruction();
    deactivate_dd("#look-up");
    deactivate_round_btn("#live-btn");
    activate_round_btn("#live-btn");
    LFM_step_num = 80;
    //next 
}

function LFM_step_80() {
    display_instruction();
    active_live_btn();
    LFM_step_num = 81;
    //next 
}

function LFM_step_81() {
    display_instruction();
    inactive_live_btn();
    activate_round_btn("#capture-btn");
    reset_dd("#pixel-dwell", 4, 1);
    deactivate_dd("#pixel-dwell");
    LFM_step_num = 82;
    //next 
}

function LFM_step_82() {
    display_instruction();
    reset_dd("#pixel-dwell", 4, 1);
    activate_dd("#pixel-dwell");
    LFM_step_num = 83;
    //next 
}

function LFM_step_83() {
    display_instruction();
    deactivate_dd("#pixel-dwell");
    displayed_img = sprites[35][4];
    deactivate_round_btn("#live-btn");
    activate_round_btn("#live-btn");
    LFM_step_num = 84;
    //next 
}

function LFM_step_84() {
    display_instruction();
    active_live_btn();
    LFM_step_num = 85;
    //next 
}

function LFM_step_85() {
    display_instruction();
    inactive_live_btn();
    activate_round_btn("#capture-btn");
    LFM_step_num = 86;
    //next 
}

function LFM_step_86() {
    display_instruction();
    LFM_step_num = 87;
    reset_dd("#look-up", 3, 2);
    $("#look-up>option:eq(2)").attr("disabled", false);
    $("#look-up").selectmenu("refresh");
    activate_dd("#look-up");
    $('#dwell-l img').attr('src', dwell_1_5.src);
    $('#dwell-m img').attr('src', dwell_1_3.src);
    $('#dwell-r img').attr('src', dwell_1_2.src);
    $("#dwell-modal").toggleClass("totally-hidden", false);
    if (!localStorage.getItem('Conf_end')) {
    gtag("event", "level_end", {
        "level_name": "Confocal 04 completed - LFM simulator",
        "success": true
      });
      localStorage.setItem('Conf_end', "completed");
  }
}

function LFM_step_87() {
    display_instruction();
    $("#label-l").html("CHANNEL 3");
    $("#close-conf-scenarios").trigger("click");
    deactivate_sqr_btn("#modal-back-btn");
    reset_dd("#pixel-dwell", 2, 4);
    activate_dd("#pixel-dwell");
    $("#fps-txt").html("0.167");
    LFM_step_num = 88;
    if (!localStorage.getItem('Conf_start')) {
    gtag("event", "level_start", {
        "level_name": "Confocal 05 begins - LFM simulator"
    }); 
        localStorage.setItem('Conf_start', "completed");
    }
    localStorage.removeItem('Conf_end');
}

function LFM_step_88() {
    display_instruction();
    activate_sqr_btn("#modal-back-btn");
    deactivate_round_btn("#live-btn");
    activate_round_btn("#live-btn");
    deactivate_dd("#pixel-dwell");
    LFM_step_num = 89;
    //next 
}

function LFM_step_89() {
    display_instruction();
    $("#live-btn").prop('disabled', true);
    reset_dd("#image-size", 2, 3);
    activate_dd("#image-size");
    $("#live-btn").prop('disabled', true);
    LFM_step_num = 90;
    //next 
}

function LFM_step_90() {
    display_instruction();
    active_live_btn();
    deactivate_round_btn("#capture-btn");
    $("#capture-btn").toggleClass("btn-disabled", false);
    LFM_step_num = 91;
    //next 
}

function LFM_step_91() {
    display_instruction();
    inactive_live_btn();
    $("#image-size option").attr("disabled", false);
    $("#image-size").val("2");
    $("#image-size").selectmenu("refresh");
    activate_dd("#image-size");
    activate_slider("#zoom");
    LFM_step_num = 92;
    if (!localStorage.getItem('Conf_end')) {
    gtag("event", "level_end", {
        "level_name": "Confocal 05 completed - LFM simulator",
        "success": true
      });
      localStorage.setItem('Conf_end', "completed");
  }
}

function LFM_step_92() {
    display_instruction();
    $("#label-l").html("CHANNEL 3");
    deactivate_sqr_btn("#modal-back-btn");
    $("#close-conf-scenarios").trigger("click");
    LFM_step_num = 93;
    reset_dd("#image-size", 3, 2);
    activate_dd("#image-size");
    if (!localStorage.getItem('Conf_start')) {
    gtag("event", "level_start", {
        "level_name": "Confocal 06 begins - LFM simulator"
    }); 
        localStorage.setItem('Conf_start', "completed");
    }
    localStorage.removeItem('Conf_end');
}

function LFM_step_93() {
    display_instruction();
    activate_sqr_btn("#modal-back-btn");
    deactivate_dd("#image-size");
    reset_dd("#scan-mode", 1);
    activate_dd("#scan-mode");
    LFM_step_num = 94;
    //next 
}

function LFM_step_94() {
    LFM_step_num = 93;
    next_step();
    //next 
}

function LFM_step_95() {
    display_instruction();
    deactivate_dd("#scan-mode");
    deactivate_round_btn("#live-btn");
    activate_round_btn("#live-btn");
    LFM_step_num = 96;
    //next 
}

function LFM_step_96() {
    display_instruction();
    active_live_btn();
    LFM_step_num = 97;
    //next 
}

function LFM_step_97() {
    display_instruction();
    inactive_live_btn();
    $('#channel-4-checkbox').css('cursor', 'pointer');
    $("#channel-4-checkbox").prop('disabled', false);
    $("#channel-4 div.channel-div").toggleClass("current-control", true);
    LFM_step_num = 98;
    //next 
}

function LFM_step_98() {
    display_instruction();
    $("#channel-4 div.channel-div").toggleClass("current-control", false);
    $("#ost-txt").html("1.63&#181;m");
    reset_slider("#laser4", 20);
    reset_slider("#gain4", 45);
    deactivate_round_btn("#live-btn");
    activate_round_btn("#live-btn");
    LFM_step_num = 99;
    //next 
}

function LFM_step_99() {
    display_instruction();
    $("#label-r").html("CHANNEL 4");
    active_live_btn();
    $("#multich-modal").toggleClass("totally-hidden", true);
    LFM_step_num = 100;
    //next 
}

function LFM_step_100() {
    display_instruction();
    inactive_live_btn();
    activate_round_btn("#capture-btn");
    LFM_step_num = 101;
    //next 
}

function LFM_step_101() {
    display_instruction();
    $("#multich02-modal").toggleClass("totally-hidden", true);
    reset_dd("#scan-mode", 2, 1);
    activate_dd("#scan-mode");
    reset_dd("#scan-mode", 2, 1);
    activate_dd("#scan-mode");
    LFM_step_num = 102;
    //next 
}

function LFM_step_102() {
    display_instruction();
    activate_round_btn("#capture-btn");
    deactivate_dd("#scan-mode");
    LFM_step_num = 103;
    //next 
}

function LFM_step_103() {
    display_instruction();
    $('#multich03-l img').attr('src', mchannel_1_3.src);
    $('#multich03-r img').attr('src', mchannel_1_6.src);
    LFM_step_num = 104;
    //next 
}

function LFM_step_104() {
    display_instruction();
    deactivate_round_btn("#live-btn");
    activate_round_btn("#live-btn");
    reset_slider("#laser2", 20);
    reset_slider("#gain2", 45);
    $("#channel-2-checkbox").prop('checked', true);
    $("#channel-2").toggleClass("disabled-channel", false);
    $('#channel-2-checkbox').css('cursor', 'not-allowed');
    $("#channel-2-checkbox").prop('disabled', false);
    $("#canvasf-modal").toggleClass("totally-hidden", true);
    LFM_step_num = 105;
    //next 
}

function LFM_step_105() {
    $("#label-l").html("CHANNEL 2");
    $("#label-r").html("CHANNEL 3");
    $("#label-f").html("CHANNEL 4");
    display_instruction();
    active_live_btn();
    LFM_step_num = 106;
    //next 
}

function LFM_step_106() {
    display_instruction();
    inactive_live_btn();
    activate_round_btn("#capture-btn");
    LFM_step_num = 107;
    if (!localStorage.getItem('Conf_end')) {
    gtag("event", "level_end", {
        "level_name": "Confocal 06 completed - LFM simulator",
        "success": true
      });
      localStorage.setItem('Conf_end', "completed");
  }
}

function LFM_step_107() {
    display_instruction();
    $("#channel-2 div.channel-div").toggleClass("current-control", true);
    $("#channel-4 div.channel-div").toggleClass("current-control", true);
    $("#close-conf-scenarios").trigger("click");
    deactivate_sqr_btn("#modal-back-btn");
    LFM_step_num = 108;
    if (!localStorage.getItem('Conf_start')) {
    gtag("event", "level_start", {
        "level_name": "Confocal 07 begins - LFM simulator"
    }); 
        localStorage.setItem('Conf_start', "completed");
    }
    localStorage.removeItem('Conf_end');
}

function LFM_step_108() {
    display_instruction();
    activate_sqr_btn("#modal-back-btn");
    $("#label-l").html("CHANNEL 3");
    $("#live-btn").prop('disabled', true);
    $("#zpos-div p").toggleClass("label-disabled", false);
    $("#zpinhole-title").toggleClass("pinhole-title-disabled", false);
    activate_slider("#zpos");
    LFM_step_num = 109;
    //next 
}

function LFM_step_109() {
    display_instruction();
    $("#zpos").toggleClass("current-slider", true);
    $("#range .stats-value .stat-title").css('opacity', '0');
    $("#range").toggleClass("stats-disabled", true);
    $('#zstacks-img').attr('src', conf_common_6.src);
    LFM_step_num = 110;
    //next 
}

function LFM_step_110() {
    display_instruction();
    deactivate_slider("#zpos");
    reset_dd("#step-size", 9);
    activate_dd("#step-size");
    $("#live-btn").prop('disabled', true);
    LFM_step_num = 111;
    //next 
}

function LFM_step_111() {
    display_instruction();
    deactivate_dd("#step-size");
    active_live_btn();
    deactivate_round_btn("#capturez-btn");
    $("#capturez-btn").toggleClass("btn-disabled", false);
    LFM_step_num = 112;
    //next 
}

function LFM_step_112() {
    display_instruction();
    $("#zstacks-modal").toggleClass("totally-hidden", true);
    inactive_live_btn();
    $('#zstacks-video').attr('src', zstack_video_1.src);
    $("#videoz-txt").html("Channel 3 3D image projection and rotation.");
    deactivate_round_btn("#capturez-btn");
    activate_round_btn("#capturez-btn");
    LFM_step_num = 113;
    //next 
}

function LFM_step_113() {
    display_instruction();
    deactivate_round_btn("#capturez-btn");
    $("#videozstacks").slider("option", "max", zstack_video_1.duration);
    reset_slider("#videozstacks");
    activate_slider("#videozstacks");
    $("#videoz-modal").toggleClass("totally-hidden", false);
    LFM_step_num = 114;
    //next 
}

function LFM_step_114() {
    display_instruction();
    reset_dd("#step-size", 3);
    $("#step-size-button .ui-selectmenu-text").html("OPTIMAL");
    activate_dd("#step-size");
    deactivate_round_btn("#capturez-btn");
    $("#capturez-btn").toggleClass("btn-disabled", false);
    LFM_step_num = 115;
    //next 
}

function LFM_step_115() {
    display_instruction();
    deactivate_dd("#step-size");
    $('#zstacks-video').attr('src', zstack_video_2.src);
    $("#videoz-txt").html("Channel 3 3D image projection and rotation.");
    deactivate_round_btn("#capturez-btn");
    activate_round_btn("#capturez-btn");
    LFM_step_num = 116;
    //next 
}

function LFM_step_116() {
    display_instruction();
    deactivate_round_btn("#capturez-btn");
    $("#videozstacks").slider("option", "max", zstack_video_2.duration);
    reset_slider("#videozstacks");
    activate_slider("#videozstacks");
    $("#videoz-modal").toggleClass("totally-hidden", false);
    LFM_step_num = 117;
    //next 
}

function LFM_step_117() {
    display_instruction();
    $("#channel-2 div.channel-div").toggleClass("current-control", true);
    $('#channel-2-checkbox').css('cursor', 'pointer');
    $("#channel-2-checkbox").prop('disabled', false);
    LFM_step_num = 118;
    //next 
}

function LFM_step_118() {
    display_instruction();
    $("#channel-2 div.channel-div").toggleClass("current-control", false);
    $("#channel-4 div.channel-div").toggleClass("current-control", true);
    $("#label-l").html("CHANNEL 2");
    $("#label-r").html("CHANNEL 3");
    $("#label-f").html("CHANNEL 4");
    $('#channel-4-checkbox').css('cursor', 'pointer');
    $("#channel-4-checkbox").prop('disabled', false);
    deactivate_round_btn("#capturez-btn");
    $("#capturez-btn").toggleClass("btn-disabled", false);
    ctx_l.clearRect(0, 0, w_h, w_h);
    ctx_r.clearRect(0, 0, w_h, w_h);
    ctx_f.clearRect(0, 0, w_h, w_h);
    LFM_step_num = 119;
    //next 
}

function LFM_step_119() {
    display_instruction();
    $("#channel-4 div.channel-div").toggleClass("current-control", false);
    $('#zstacks-video').attr('src', zstack_video_3.src);
    $("#videoz-txt").html("All channels 3D image projection and rotation.");
    $("#canvasf-modal").toggleClass("totally-hidden", false);
    deactivate_round_btn("#capturez-btn");
    activate_round_btn("#capturez-btn");
    LFM_step_num = 120;
    //next 
}

function LFM_step_120() {
    display_instruction();
    $("#single-light-path .light-path").css('opacity', '0');
    deactivate_round_btn("#capturez-btn");
    $("#videozstacks").slider("option", "max", zstack_video_3.duration);
    reset_slider("#videozstacks");
    activate_slider("#videozstacks");
    $("#videoz-modal").toggleClass("totally-hidden", false);
    $("#activities-btn").trigger("click");
    LFM_step_num = 121;
    if (!localStorage.getItem('Conf_end')) {
    gtag("event", "level_end", {
        "level_name": "Confocal 07 completed - LFM simulator",
        "success": true
      });
      localStorage.setItem('Conf_end', "completed");
  }
}

function LFM_step_121() {
    display_instruction();
    $("div.mode-item").toggleClass("current-control", false);
    $("#bf").toggleClass("totally-hidden", true);
    $("#confocal").toggleClass("totally-hidden", true);
    $("#sted").toggleClass("totally-hidden", true);
    $("#smlm").toggleClass("totally-hidden", false);
    $("#conf-scenarios-modal").toggleClass("totally-hidden", true);
    activate_sqr_btn("#smlm-lp-btn");
    deactivate_sqr_btn("#modal-back-btn");
    activate_dd("#smlm-objective");
    LFM_step_num = 122;
}

function LFM_step_122() {
    display_instruction();
    activate_sqr_btn("#modal-back-btn");
    deactivate_dd("#smlm-objective");
    deactivate_round_btn("#smlm-live-btn");
    activate_round_btn("#smlm-live-btn");
    LFM_step_num = 123;

}

function LFM_step_123() {
    display_instruction();
    smlm_data_ch1[0].sprite_arr = sprites[42];
    imgSeqAnimation(false, 0, 5, smlm_data_ch1, undefined, undefined, 45);
    $("#smlm-live-btn").prop('disabled', true);
    $("#smlm-channel-1-div").toggleClass("current-control", true);
    $('#channel-1-checkbox').css('cursor', 'pointer');
    $("#channel-1-checkbox").prop('disabled', false);
    LFM_step_num = 124;
}

function LFM_step_124() {
    display_instruction();
    change_animation(43);
    $("#smlm-laser").slider("value", 1);
    $("#smlm-laser .ui-slider-handle").text("1%");
    deactivate_slider("#smlm-laser");
    activate_dd("#smlm-exposure");
    LFM_step_num = 125;
}

function LFM_step_125() {
    display_instruction();
    change_animation(45);
    deactivate_dd("#smlm-exposure");
    $("#smlm-channel-2").toggleClass("disabled-channel", false);
    activate_slider("#smlm-focus");
    LFM_step_num = 126;
}

function LFM_step_126() {
    display_instruction();
    deactivate_slider("#smlm-focus");
    $("#smlm-exposure option").attr("disabled", false);
    $("#smlm-exposure option:last-child").attr("disabled", true);
    $("#smlm-exposure").selectmenu("refresh");
    $("#smlm-exposure-button .ui-selectmenu-text").html("200 ms");
    activate_dd("#smlm-exposure");
    LFM_step_num = 127;
}

function LFM_step_127() {
    display_instruction();
    active_live_btn("#smlm-live-btn");
    deactivate_dd("#smlm-exposure");
    LFM_step_num = 128;
}

function LFM_step_128() {
    display_instruction();
    inactive_live_btn("#smlm-live-btn");
    deactivate_round_btn("#smlm-capture-btn");
    activate_round_btn("#smlm-capture-btn");
    LFM_step_num = 129;
}

function LFM_step_129() {
    display_instruction();
    $("#smlm-light-path .light-path").css('opacity', '0');
    inactive_live_btn("#smlm-capture-btn");
    LFM_step_num = 130;
}

function LFM_step_130() {
    display_instruction();
    deactivate_round_btn("#smlm-live-btn");
    activate_round_btn("#smlm-live-btn");
    LFM_step_num = 130;
}

function LFM_step_131() {
    display_instruction();
    $("#smlm-live-btn").prop('disabled', true);
    activate_dd("#smlm-imgsize");
    deactivate_dd("#smlm-exposure");
    LFM_step_num = 132;
}

function LFM_step_132() {
    display_instruction();
    deactivate_dd("#smlm-imgsize");
    $("#smlm-exposure option").attr("disabled", false);
    $("#smlm-exposure option:last-child").attr("disabled", true);
    $("#smlm-exposure").selectmenu("refresh");
    $("#smlm-exposure-button .ui-selectmenu-text").html("500 ms");
    activate_dd("#smlm-exposure");
    LFM_step_num = 133;
}

function LFM_step_133() {
    display_instruction();
    deactivate_dd("#smlm-exposure");
    activate_slider("#smlm-laser");
    LFM_step_num = 134;
}

function LFM_step_134() {
    display_instruction();
    active_live_btn("#smlm-live-btn");
    deactivate_slider("#smlm-laser");
    LFM_step_num = 135;
}

function LFM_step_135() {
    display_instruction();
    activate_dd("#smlm-frames");
    inactive_live_btn("#smlm-live-btn");
    LFM_step_num = 136;
}

function LFM_step_136() {
    display_instruction();
    canvas_video_l = document.getElementById("smlm_10_1");
    deactivate_dd("#smlm-frames");
    deactivate_round_btn("#smlm-capturesmlm-btn");
    activate_round_btn("#smlm-capturesmlm-btn");
    LFM_step_num = 137;
}

function LFM_step_137() {
    display_instruction();
    $("#smlm-light-path .light-path").css('opacity', '0');
    deactivate_round_btn("#smlm-capturesmlm-btn");
    LFM_step_num = 138;
}

function LFM_step_138() {
    display_instruction();
    reset_dd("#smlm-dataset", 1);
    activate_dd("#smlm-dataset");
    LFM_step_num = 138;
}

function LFM_step_139() {
    display_instruction();
    deactivate_dd("#smlm-dataset");
    activate_slider("#int-threshold");
    $("#int-threshold-range").toggleClass("label-disabled", false);
    LFM_step_num = 140;
}

function LFM_step_140() {
    display_instruction();
    deactivate_slider("#int-threshold");
    $("#int-threshold-range").toggleClass("label-disabled", true);
    activate_dd("#smlm-algorithm");
    LFM_step_num = 141;
}

function LFM_step_141() {
    display_instruction();
    canvas_video_l = document.getElementById("smlm_10_3");
    deactivate_dd("#smlm-algorithm");
    activate_round_btn("#smlm-processsmlm-btn");
    LFM_step_num = 142;
}

function LFM_step_142() {
    display_instruction();
    $("#smlm-light-path .light-path").css('opacity', '0');
    deactivate_round_btn("#smlm-processsmlm-btn");
    activate_dd("#smlm-display");
    LFM_step_num = 143;
}

function LFM_step_143() {
    display_instruction();
    $("#smlm-display-button").toggleClass("current-control", false);
    LFM_step_num = 144;
}

function LFM_step_144() {
    display_instruction();
    smlm_ctx_l.clearRect(0, 0, w_h, w_h);
    smlm_ctx_r.clearRect(0, 0, w_h, w_h);
    draw_single(smlm_ctx_l, smlm_14_1);
    deactivate_dd("#smlm-display");
    $("#smlm-act-laser-txt").toggleClass("label-disabled", false);
    $('#actlaser-checkbox').css('cursor', 'pointer');
    $("#actlaser-checkbox").prop('disabled', false);
    $("#smlm-act-laser-div").toggleClass("current-control", true);
    $("#smlm-algorithm").val("0");
    $("#smlm-algorithm").selectmenu("refresh");
    $("#smlm-display").val("0");
    $("#smlm-display-button .ui-selectmenu-text").html("");
    reset_slider("#int-threshold", 0);
    LFM_step_num = 145;
}

function LFM_step_145() {
    display_instruction();
    $("#smlm-act-laser-div").toggleClass("current-control", false);
    $(".laser-stats").toggleClass("totally-hidden", false);
    $("#inside-smlm-channel4 .stats").toggleClass("stats-disabled", false);
    reset_dd("#smlm-frames", 5);
    $("#smlm #smlm-frames-button .ui-selectmenu-text").html("5000");
    activate_dd("#smlm-frames");
    LFM_step_num = 146;
}

function LFM_step_146() {
    display_instruction();
    canvas_video_l = document.getElementById("smlm_10_5");
    deactivate_dd("#smlm-frames");
    deactivate_round_btn("#smlm-capturesmlm-btn");
    activate_round_btn("#smlm-capturesmlm-btn");
    LFM_step_num = 147;
}

function LFM_step_147() {
    display_instruction();
    $("#smlm-light-path .light-path").css('opacity', '0');
    deactivate_round_btn("#smlm-capturesmlm-btn");
    LFM_step_num = 148;
}

function LFM_step_148() {
    display_instruction();
    reset_dd("#smlm-dataset", 2);
    $("#smlm #smlm-dataset-button .ui-selectmenu-text").html("5000 frames, no activation");
    activate_dd("#smlm-dataset");
    LFM_step_num = 148;
}

function LFM_step_149() {
    display_instruction();
    deactivate_dd("#smlm-dataset");
    activate_slider("#int-threshold");
    $("#int-threshold-range").toggleClass("label-disabled", false);
    LFM_step_num = 150;
}

function LFM_step_150() {
    display_instruction();
    deactivate_slider("#int-threshold");
    $("#int-threshold-range").toggleClass("label-disabled", true);
    activate_dd("#smlm-algorithm");
    LFM_step_num = 151;
}

function LFM_step_151() {
    display_instruction();
    canvas_video_l = document.getElementById("smlm_10_7");
    deactivate_dd("#smlm-algorithm");
    activate_round_btn("#smlm-processsmlm-btn");
    LFM_step_num = 152;
}

function LFM_step_152() {
    display_instruction();
    $("#smlm-light-path .light-path").css('opacity', '0');
    deactivate_round_btn("#smlm-processsmlm-btn");
    activate_dd("#smlm-display");
    LFM_step_num = 153;
}

function LFM_step_153() {
    display_instruction();
    $("#smlm-display-button").toggleClass("current-control", false);
    $("#smlm-drift p").toggleClass("label-disabled", false);
    $('#drift-checkbox').css('cursor', 'pointer');
    $("#drift-checkbox").prop('disabled', false);
    $("#smlm-drift").toggleClass("current-control", true);
    LFM_step_num = 154;
}

function LFM_step_154() {
    display_instruction();
    $("#smlm-drift").toggleClass("current-control", false);
    if (!localStorage.getItem('Conf_end')) {
    gtag("event", "level_end", {
        "level_name": "SMLM mode completed - LFM simulator",
        "success": true
      });
      localStorage.setItem('Conf_end', "completed");
  }
}

function LFM_step_155() {
    display_instruction();
    $("#sted").toggleClass("totally-hidden", false);
    $("#bf").toggleClass("totally-hidden", true);
    $("#confocal").toggleClass("totally-hidden", true);
    $("#smlm").toggleClass("totally-hidden", true);
    deactivate_sqr_btn("#modal-back-btn");
    activate_sqr_btn("#sted-lp-btn");
    LFM_step_num = 156;
}

function LFM_step_156() {
    display_instruction();
    activate_sqr_btn("#modal-back-btn");
    activate_dd("#sted-objective");
    LFM_step_num = 157;
}

function LFM_step_157() {
    display_instruction();
    deactivate_dd("#sted-objective");
    activate_dd("#sted-image-size");
    LFM_step_num = 158;
}

function LFM_step_158() {
    display_instruction();
    deactivate_dd("#sted-image-size");
    activate_dd("#sted-pixel-dwell");
    LFM_step_num = 159;
}

function LFM_step_159() {
    display_instruction();
    deactivate_dd("#sted-pixel-dwell");
    // $("#sted-channel-1").toggleClass("disabled-channel", false);
    $("#sted-channel-1 div#sted-channel-1-div").toggleClass("current-control", true);
    $('#sted-channel-1-checkbox').css('cursor', 'pointer');
    $("#sted-channel-1-checkbox").prop('disabled', false);
    LFM_step_num = 160;
}

function LFM_step_160() {
    display_instruction();
    deactivate_slider("#sted-channel-1-laser");
    deactivate_round_btn("#sted-live-btn");
    activate_round_btn("#sted-live-btn");
    LFM_step_num = 161;
}

function LFM_step_161() {
    display_instruction();
    LFM_step_num = 162;
}

function LFM_step_162() {
    display_instruction();
    activate_slider("#sted-zoom");
    $("#sted-zoom-val").toggleClass("label-disabled", false);
    $("#pixel-size-div").toggleClass("div-disabled", false);
    LFM_step_num = 163;
}

function LFM_step_163() {
    display_instruction();
    deactivate_slider("#sted-zoom");
    $("#sted-zoom-val").toggleClass("label-disabled", true);
    active_live_btn("#sted-live-btn");
    LFM_step_num = 164;
}

function LFM_step_164() {
    display_instruction();
    inactive_live_btn("#sted-live-btn");
    activate_round_btn("#sted-capture-btn");
    LFM_step_num = 165;
}

function LFM_step_165() {
    display_instruction();
    //stop light path
    deactivate_round_btn("#sted-capture-btn");
    LFM_step_num = 166;
}

function LFM_step_166() {
    display_instruction();
    $("#sted-laser-div").toggleClass("disabled-channel", true);
    activate_slider("#sted-channel-1-laser");
    LFM_step_num = 167;
}

function LFM_step_167() {
    display_instruction();
    deactivate_slider("#sted-channel-1-laser");
    $("#sted-laser-div").toggleClass("disabled-channel", false);
    activate_slider("#sted-laser");
    LFM_step_num = 168;
}

function LFM_step_168() {
    display_instruction();
    deactivate_slider("#sted-laser");
    activate_dd("#sted-l-accumulation");
    LFM_step_num = 169;
}

function LFM_step_169() {
    display_instruction();
    activate_round_btn("#sted-capture-btn");
    deactivate_dd("#sted-l-accumulation");
    LFM_step_num = 170;
}

function LFM_step_170() {
    display_instruction();
    //stop light path
    $("#sted-compare-txt-l").html("CONFOCAL");
    $("#sted-compare-txt-r").html("STED");
    deactivate_round_btn("#sted-capture-btn");
    $('#sted-compare-l img').attr('src', sted_2.src);
    $('#sted-compare-r img').attr('src', sted_3.src);
    sted_compare_frame = $(".sted-compare-zoom").width();
    $(".sted-compare-zoom").width(sted_compare_frame);
    $(".sted-compare-zoom").height(sted_compare_frame);
    sted_compare_width = $(".sted-compare-zoom img").width();
    LFM_step_num = 171;
}

function LFM_step_171() {
    display_instruction();
    activate_slider("#sted-laser");
    LFM_step_num = 172;
}

function LFM_step_172() {
    display_instruction();
    deactivate_slider("#sted-laser");
    activate_round_btn("#sted-capture-btn");
    LFM_step_num = 173;
}

function LFM_step_173() {
    display_instruction();
    //stop light path
    deactivate_round_btn("#sted-capture-btn");
    deactivate_round_btn("#sted-autoscale-btn");
    activate_round_btn("#sted-autoscale-btn");
    LFM_step_num = 174;
}

function LFM_step_174() {
    display_instruction();
    $("#sted-compare3-txt-l").html("Lower (6%) STED laser intensity");
    $("#sted-compare3-txt-c").html("Higher (35%) STED laser intensity");
    $("#sted-compare3-txt-r").html("Higher (35%) STED laser intensity<br>(with autoscale)");
    $('#sted-compare3-l img').attr('src', sted_3.src);
    $('#sted-compare3-c img').attr('src', sted_4.src);
    $('#sted-compare3-r img').attr('src', sted_12.src);
    sted_compare_frame = $(".sted-compare-zoom").width();
    $(".sted-compare-zoom").width(sted_compare_frame);
    $(".sted-compare-zoom").height(sted_compare_frame);
    sted_compare_width = $(".sted-compare-zoom img").width();
    LFM_step_num = 175;
}

function LFM_step_175() {
    display_instruction();
    active_live_btn("#sted-autoscale-btn");
    reset_dd("#sted-l-accumulation", 1, 2);
    LFM_step_num = 176;
}

function LFM_step_176() {
    display_instruction();
    inactive_live_btn("#sted-autoscale-btn");
    activate_dd("#sted-l-accumulation");
    LFM_step_num = 177;
}

function LFM_step_177() {
    display_instruction();
    deactivate_dd("#sted-l-accumulation");
    activate_round_btn("#sted-capture-btn");
    LFM_step_num = 178;
}

function LFM_step_178() {
    display_instruction();
    deactivate_round_btn("#sted-capture-btn");
    LFM_step_num = 179;
}

function LFM_step_179() {
    display_instruction();
    activate_round_btn("#sted-deconvolution-btn");
    LFM_step_num = 180;
}

function LFM_step_180() {
    display_instruction();
    $("#sted-compare-txt-l").html("STED with 16x line accumulation");
    $("#sted-compare-txt-r").html("STED with 16x line accumulation + deconvolution");
    $('#sted-compare-l img').attr('src', sted_5.src);
    $('#sted-compare-r img').attr('src', sted_9.src);
    sted_compare_frame = $(".sted-compare-zoom").width();
    $(".sted-compare-zoom").width(sted_compare_frame);
    $(".sted-compare-zoom").height(sted_compare_frame);
    sted_compare_width = $(".sted-compare-zoom img").width();
    LFM_step_num = 181;
}

function LFM_step_181() {
    display_instruction();
    $('#sted-compare-txt-l').html("");
    $('#sted-compare-txt-r').html("");
    activate_dd("#sted-look-up");
    LFM_step_num = 182;
}

function LFM_step_182() {
    display_instruction();
    deactivate_dd("#sted-look-up");
    LFM_step_num = 183;
}

function LFM_step_183() {
    display_instruction();
    LFM_step_num = 184;
}

function LFM_step_184() {
    display_instruction();
    LFM_step_num = 185;
}

function LFM_step_185() {
    display_instruction();
    activate_round_btn("#sted-deconvolution-btn");
    $("#sted-deconvolution-btn").css("cursor", "pointer");
    $("#sted-deconvolution-btn").prop('disabled', false);
    LFM_step_num = 186;
}

function LFM_step_186() {
    display_instruction();
    stedExc = 1;
    stedLaser = 2;
    activate_slider("#sted-channel-1-laser");
    inactive_live_btn("#sted-deconvolution-btn");
    $("#sted-deconvolution-btn").css("cursor", "not-allowed");
    LFM_step_num = 187;
}

function LFM_step_187() {
    display_instruction();
    reset_dd("#sted-l-accumulation", 2, 3);
    deactivate_slider("#sted-channel-1-laser");
    activate_dd("#sted-l-accumulation");
    deactivate_round_btn("#sted-capture-btn");
    deactivate_round_btn("#sted-autoscale-btn");
    autoscale_bool = 0;
    LFM_step_num = 188;
}

function LFM_step_188() {
    display_instruction();
    deactivate_dd("#sted-l-accumulation");
    activate_round_btn("#sted-capture-btn");
    LFM_step_num = 189;
}

function LFM_step_189() {
    display_instruction();
    deactivate_round_btn("#sted-autoscale-btn");
    activate_round_btn("#sted-autoscale-btn");
    $("#sted-autoscale-btn").css("cursor", "pointer");
    deactivate_round_btn("#sted-capture-btn");
    LFM_step_num = 190;
}

function LFM_step_190() {
    display_instruction();
    activate_slider("#sted-channel-1-laser");
    deactivate_round_btn("#sted-capture-btn");
    deactivate_round_btn("#sted-autoscale-btn");
    $("#sted-autoscale-btn").css("cursor", "not-allowed");
    LFM_step_num = 191;
}

function LFM_step_191() {
    display_instruction();
    deactivate_slider("#sted-channel-1-laser");
    activate_round_btn("#sted-capture-btn");
    LFM_step_num = 192;
}

function LFM_step_192() {
    display_instruction();
    deactivate_round_btn("#sted-capture-btn");
    deactivate_round_btn("#sted-autoscale-btn");
    activate_round_btn("#sted-autoscale-btn");
    $("#sted-autoscale-btn").css("cursor", "pointer");
    LFM_step_num = 193;
}

function LFM_step_193() {
    display_instruction();
    deactivate_round_btn("#sted-autoscale-btn");
    $("#sted-autoscale-btn").css("cursor", "not-allowed");
    activate_slider("#sted-channel-1-laser");
    LFM_step_num = 194;
}

function LFM_step_194() {
    display_instruction();
    deactivate_slider("#sted-channel-1-laser");
    activate_round_btn("#sted-capture-btn");
    LFM_step_num = 195;
}

function LFM_step_195() {
    display_instruction();
    activate_round_btn("#sted-capture-btn");
    deactivate_round_btn("#sted-capture-btn");
    deactivate_round_btn("#sted-autoscale-btn");
    $("#sted-autoscale-btn").css("cursor", "pointer");
    activate_round_btn("#sted-autoscale-btn");
    LFM_step_num = 196;
}

function LFM_step_196() {
    display_instruction();
    $("#sted-compare3-txt-l").html("2% excitation power");
    $("#sted-compare3-txt-c").html("6% excitation power");
    $("#sted-compare3-txt-r").html("18% excitation power");
    deactivate_round_btn("#sted-autoscale-btn");
    $("#sted-autoscale-btn").css("cursor", "not-allowed");
    deactivate_round_btn("#sted-capture-btn");
    $('#sted-compare3-l img').attr('src', sted_61.src);
    $('#sted-compare3-c img').attr('src', sted_20.src);
    $('#sted-compare3-r img').attr('src', sted_65.src);
    sted_compare_frame = $(".sted-compare-zoom").width();
    $(".sted-compare-zoom").width(sted_compare_frame);
    $(".sted-compare-zoom").height(sted_compare_frame);
    sted_compare_width = $(".sted-compare-zoom img").width();
    LFM_step_num = 197;
}

function LFM_step_197() {
    display_instruction();
    LFM_step_num = 198;
}

function LFM_step_198() {
    display_instruction();
    activate_slider("#sted-channel-1-laser");
    LFM_step_num = 199;
}

function LFM_step_199() {
    display_instruction();
    deactivate_slider("#sted-channel-1-laser");
    activate_slider("#sted-laser");
    LFM_step_num = 200;
}

function LFM_step_200() {
    display_instruction();
    deactivate_slider("#sted-laser");
    activate_round_btn("#sted-capture-btn");
    LFM_step_num = 201;
}

function LFM_step_201() {
    display_instruction();
    deactivate_round_btn("#sted-capture-btn");
    deactivate_round_btn("#sted-autoscale-btn");
    $("#sted-autoscale-btn").css("cursor", "pointer");
    activate_round_btn("#sted-autoscale-btn");
    LFM_step_num = 202;
}

function LFM_step_202() {
    display_instruction();
    activate_round_btn("#sted-capture-btn", false);
    activate_slider("#sted-channel-1-laser");
    activate_slider("#sted-laser");
    active_live_btn("#sted-autoscale-btn");
    activate_dd("#sted-l-accumulation");
    $("#sted-l-accumulation>option:eq(1)").attr("disabled", false);
    $("#sted-l-accumulation").selectmenu("refresh");
    activate_dd("#sted-look-up");
    $("#sted-look-up>option:eq(1)").attr("disabled", false);
    $("#sted-look-up>option:eq(2)").attr("disabled", false);
    $("#sted-look-up").selectmenu("refresh");
    $(".current-control").toggleClass("current-control", false);
    $(".current-slider").toggleClass("current-slider", false);
    LFM_step_num = 203;
    if (!localStorage.getItem('Conf_end')) {
    gtag("event", "level_end", {
        "level_name": "STED mode completed - LFM simulator",
        "success": true
      });
      localStorage.setItem('Conf_end', "completed");
  }
}

function LFM_step_203() {
    display_instruction();
    lightPath.innerHTML = dic_lightpath.replace(/@import[^;]+;/g,'');
    $("div.mode-item").toggleClass("current-control", false);
    $("#bf").toggleClass("totally-hidden", false);
    $("#confocal").toggleClass("totally-hidden", true);
    $("#sted").toggleClass("totally-hidden", true);
    $("#smlm").toggleClass("totally-hidden", true);
    deactivate_sqr_btn("#bf-back-btn");
    dragPattern(".dragsample", "684 626", next_step);
    $('.petri-phase-labels').toggleClass('totally-hidden', true);
    $('.petri-dark-labels').toggleClass('totally-hidden', true);
    $('.petri-dic-labels').toggleClass('totally-hidden', false);
    LFM_step_num = 204;
}

function LFM_step_204() {
    display_instruction();
    activate_sqr_btn("#bf-back-btn");
    activate_round_btn("#bf-insert-btn3");
    activate_round_btn("#bf-insert-btn4");
    LFM_step_num = 205;
}

function LFM_step_205() {
    display_instruction();
    activate_sqr_btn("#10x-btn", "#bf-objectives-label");
    LFM_step_num = 206;
}

function LFM_step_206() {
    display_instruction();
    $("#10x-btn").css("cursor", "not-allowed");
    activate_round_btn("#bf-insert-btn1");
    $("#bf-insert-btn1").css("cursor", "pointer");
    $("#bf-canvas-mid").toggleClass("totally-hidden", false);
    current_dic = dic_1;
    modes_set_img_filters();
    LFM_step_num = 207;
}

function LFM_step_207() {
    display_instruction();
    activate_slider("#bf-lintensity");
    current_dic = dic_2;
    modes_set_img_filters();
    LFM_step_num = 208;
}

function LFM_step_208() {
    display_instruction();
    activate_slider("#bf-focus1");
    LFM_step_num = 209;
}

function LFM_step_209() {
    display_instruction();
    activate_slider("#bf-moveslide");
    LFM_step_num = 210;
}

function LFM_step_210() {
    display_instruction();
    activate_sqr_btn("#40x-btn", "#bf-objectives-label");
    LFM_step_num = 211;
}

function LFM_step_211() {
    display_instruction();
    deactivate_sqr_btn("#10x-btn");
    $("#40x-btn").css("cursor", "not-allowed");
    activate_round_btn("#bf-insert-btn2");
    $("#bf-insert-btn2").css("cursor", "pointer");
    LFM_step_num = 212;
}

function LFM_step_212() {
    display_instruction();
    $("#bf-insert-btn1").css("cursor", "not-allowed");
    deactivate_round_btn("#bf-insert-btn1");
    activate_slider("#bf-lintensity");
    LFM_step_num = 213;
}

function LFM_step_213() {
    display_instruction();
    activate_slider("#bf-focus1");
    LFM_step_num = 214;
}

function LFM_step_214() {
    display_instruction();
    activate_slider("#bf-moveslide");
    deactivate_slider("#bf-focus1");
    LFM_step_num = 215;
}

function LFM_step_215() {
    display_instruction();
    $("#white-btn").toggleClass("totally-hidden", true);
    $("#lut-btn").toggleClass("totally-hidden", true);
    activate_sqr_btn("#imgsoft-btn");
    LFM_step_num = 216;
}

function LFM_step_216() {
    display_instruction();
    $("#imgsoft-btn").css("cursor", "not-allowed"); 
    activate_slider("#exposure");
    deactivate_slider("#bf-lintensity");
    $("#exposure-vals p").toggleClass("label-disabled", false);
    activate_sqr_btn("#bf-capture-btn");
    LFM_step_num = 217;
    if (!localStorage.getItem('Conf_end')) {
    gtag("event", "level_end", {
        "level_name": "DIC mode completed - LFM simulator",
        "success": true
      });
      localStorage.setItem('Conf_end', "completed");
  }
}

function LFM_step_217() {
    display_instruction();
    lightPath.innerHTML = dic_lightpath.replace(/@import[^;]+;/g,'');
    $("div.mode-item").toggleClass("current-control", false);
    $("#bf").toggleClass("totally-hidden", false);
    $("#confocal").toggleClass("totally-hidden", true);
    $("#sted").toggleClass("totally-hidden", true);
    $("#smlm").toggleClass("totally-hidden", true);
    deactivate_sqr_btn("#bf-back-btn");
    dragPattern(".dragsample", "684 626", next_step);
    $('.petri-dic-labels').toggleClass('totally-hidden', true);
    $('.petri-dark-labels').toggleClass('totally-hidden', true);
    $('.petri-phase-labels').toggleClass('totally-hidden', false);
    LFM_step_num = 218;
}

function LFM_step_218() {
    display_instruction();
    activate_sqr_btn("#bf-back-btn");
    activate_sqr_btn("#10x-btn", "#bf-objectives-label");
    LFM_step_num = 219;
}

function LFM_step_219() {
    display_instruction();
    activate_slider("#bf-lintensity");
    $("#10x-btn").css("cursor", "not-allowed");
    $("#bf-canvas-mid").toggleClass("totally-hidden", false);
    current_dic = phase_1;
    modes_set_img_filters();
    LFM_step_num = 220;
}

function LFM_step_220() {
    display_instruction();
    activate_slider("#bf-focus1");
    LFM_step_num = 221;
}

function LFM_step_221() {
    display_instruction();
    activate_round_btn("#bf-insert-btn1");
    $("#bf-insert-btn1").css("cursor", "pointer");
    LFM_step_num = 222;
}

function LFM_step_222() {
    display_instruction();
    phase_randomPercentage = (60 + Math.random() * 40) / 100;
    phase_angleRad = Math.random() * 2 * Math.PI;
    activate_sqr_btn("#eyepiece-btn", "#eyepiece-label");
    $("#bf-insert-btn1").css("cursor", "not-allowed"); 
    LFM_step_num = 223;
}

function LFM_step_223() {
    phase_rings(undefined, undefined, 30);
    display_instruction();
    activate_round_btn("#bf-insert-btn4");
    $("#bf-insert-btn4").css("cursor", "pointer");
    deactivate_slider("#bf-lintensity");
    $("#eyepiece-btn").css("cursor", "not-allowed"); 
    $("#bf-cfocus").slider("value", 30);
    LFM_step_num = 224;
}

function LFM_step_224() {
    phase_rings();
    display_instruction();
    $("#bf-insert-btn4").css("cursor", "not-allowed"); 
    $("#condenser-btn").trigger("click");
    activate_slider("#bf-cfocus");
    LFM_step_num = 225;
}

function LFM_step_225() {
    phase_rings(undefined, undefined, phase_ring_in_focus);
    deactivate_slider("#bf-cfocus");
    display_instruction();
    $("#condenserleft-div").toggleClass("current-control", true);
    activate_condenserPos();
    let rings_x_offset = white_ring_originX - (w_h/2);
    let rings_y_offset = white_ring_originY - (w_h/2);
    rings_incrementX = rings_x_offset;
    rings_incrementY = rings_y_offset;
    // console.log(`%%%%%%%%% rings_x_offset=${rings_x_offset} --- rings_y_offset=${rings_y_offset} --- white_ring_originX=${white_ring_originX} --- white_ring_originY=${white_ring_originY}`);
    LFM_step_num = 226;
}

function LFM_step_226() {
    display_instruction();
    $("#condenserleft-div").toggleClass("current-control", false);
    activate_round_btn("#bf-insert-btn4");
    $("#bf-insert-btn4").prop('disabled', false);
    $("#bf-insert-btn4").css("cursor", "pointer");
    LFM_step_num = 227;
}

function LFM_step_227() {
    rings_incrementX = 0;
    rings_incrementY = 0;
    $("#bf-insert-btn4").css("cursor", "not-allowed"); 
    phase_rings(undefined, undefined, 10);
    display_instruction();
    activate_sqr_btn("#eyepiece-btn");
    modes_bright_val = 15;
    $("#bf-lintensity").slider("value", modes_bright_val);
    LFM_step_num = 228;
}

function LFM_step_228() {
    display_instruction();
    $("#eyepiece-btn").css("cursor", "not-allowed");
    $("#imaging-btn").trigger("click");
    current_dic = phase_2;
    modes_set_img_filters();
    activate_slider("#bf-lintensity");
    LFM_step_num = 229;
}

function LFM_step_229() {
    display_instruction();
    activate_sqr_btn("#40x-btn");
    LFM_step_num = 230;
}

function LFM_step_230() {
    display_instruction();
    activate_slider("#bf-lintensity");
    LFM_step_num = 231;
}

function LFM_step_231() {
    display_instruction();
    // deactivate_slider("#bf-lintensity");
    activate_slider("#bf-focus1");
    LFM_step_num = 232;
}

function LFM_step_232() {
    display_instruction();
    deactivate_slider("#bf-focus1");
    activate_round_btn("#bf-insert-btn2");
    LFM_step_num = 233;
}

function LFM_step_233() {
    display_instruction();
    phase_randomPercentage = (60 + Math.random() * 40) / 100;
    phase_angleRad = Math.random() * 2 * Math.PI;
    activate_sqr_btn("#eyepiece-btn", "#eyepiece-label");
    $("#bf-insert-btn2").css("cursor", "not-allowed"); 
    LFM_step_num = 234;
}

function LFM_step_234() {
    phase_rings();
    display_instruction();
    activate_round_btn("#bf-insert-btn4");
    $("#bf-insert-btn4").css("cursor", "pointer");
    deactivate_slider("#bf-lintensity");
    $("#eyepiece-btn").css("cursor", "not-allowed"); 
    $("#bf-cfocus").slider("value", 55);
    LFM_step_num = 235;
}

function LFM_step_235() {
    phase_rings();
    display_instruction();
    $("#bf-insert-btn4").css("cursor", "not-allowed"); 
    $("#condenser-btn").trigger("click");
    phase_ring_in_focus = 45;
    activate_slider("#bf-cfocus");
    LFM_step_num = 236;
}

function LFM_step_236() {
    phase_rings(undefined, undefined, phase_ring_in_focus);
    deactivate_slider("#bf-cfocus");
    display_instruction();
    $("#condenserleft-div").toggleClass("current-control", true);
    activate_condenserPos();
    let rings_x_offset = white_ring_originX - (w_h/2);
    let rings_y_offset = white_ring_originY - (w_h/2);
    rings_incrementX = rings_x_offset;
    rings_incrementY = rings_y_offset;
    // console.log(`%%%%%%%%% rings_x_offset=${rings_x_offset} --- rings_y_offset=${rings_y_offset} --- white_ring_originX=${white_ring_originX} --- white_ring_originY=${white_ring_originY}`);
    LFM_step_num = 237;
}

function LFM_step_237() {
    display_instruction();
    $("#condenserleft-div").toggleClass("current-control", false);
    activate_round_btn("#bf-insert-btn4");
    $("#bf-insert-btn4").prop('disabled', false);
    $("#bf-insert-btn4").css("cursor", "pointer");
    LFM_step_num = 238;
}

function LFM_step_238() {
    rings_incrementX = 0;
    rings_incrementY = 0;
    $("#bf-insert-btn4").css("cursor", "not-allowed"); 
    phase_rings(undefined, undefined, 10);
    display_instruction();
    activate_sqr_btn("#eyepiece-btn");
    LFM_step_num = 239;
}

function LFM_step_239() {
    display_instruction();
    $("#eyepiece-btn").css("cursor", "not-allowed");
    $("#white-btn").toggleClass("totally-hidden", true);
    $("#lut-btn").toggleClass("totally-hidden", true);
    activate_sqr_btn("#imgsoft-btn");
    $("#imaging-btn").trigger("click");
    current_dic = phase_5;
    activate_slider("#bf-lintensity"); 
    $("#bf-lintensity").toggleClass("current-slider", false);
    modes_set_img_filters();
    LFM_step_num = 240;
}

function LFM_step_240() {
    display_instruction();
    $("#imgsoft-btn").css("cursor", "not-allowed"); 
    activate_slider("#exposure");
    deactivate_slider("#bf-lintensity");
    $("#exposure-vals p").toggleClass("label-disabled", false);
    activate_sqr_btn("#bf-capture-btn");
    LFM_step_num = 241;
    if (!localStorage.getItem('Conf_end')) {
    gtag("event", "level_end", {
        "level_name": "Phase mode completed - LFM simulator",
        "success": true
      });
      localStorage.setItem('Conf_end', "completed");
  }
}

function LFM_step_241() {
    display_instruction();
    console.log({polar_rock_bool});
    lightPath.innerHTML = bf_lightpath.replace(/@import[^;]+;/g,'');
    $('.bf-labels').toggleClass('totally-hidden', true);
    $('.fluorescence-labels').toggleClass('totally-hidden', true);
    $('.polar-labels').toggleClass('totally-hidden', false);
    $("div.mode-item").toggleClass("current-control", false);
    $("#bf").toggleClass("totally-hidden", false);
    $("#confocal").toggleClass("totally-hidden", true);
    $("#sted").toggleClass("totally-hidden", true);
    $("#smlm").toggleClass("totally-hidden", true);
    deactivate_sqr_btn("#bf-back-btn");
    dragPattern("#polar-cell", "684 626", next_step, "#polar-samples");
    dragPattern("#polar-rock", "684 626", next_step, "#polar-samples");
    LFM_step_num = 242;
}

function LFM_step_242() {
    display_instruction(); 
    activate_sqr_btn("#bf-back-btn");
    activate_sqr_btn("#10x-btn", "#bf-objectives-label");
    $("#polar-cover-layer").toggleClass("totally-hidden", false);
    polar_rock_bool ? $(".polar-cell-sample").toggleClass("totally-hidden", true) : $(".polar-rock-sample").toggleClass("totally-hidden", true);
    polar_rock_bool ? dic_true_bright = 65 : dic_true_bright = 53;
    polar_rock_bool ? instruction_step_246 = instruction_step_246_rock : instruction_step_246 = instruction_step_246_cell;
    polar_rock_bool ? dic_true_bright = 50 : dic_true_bright = 45;
    polar_rock_bool ? $("#bf-moveslide").slider("option", "max", 100) : $("#bf-moveslide").slider("option", "max", 1);
    LFM_step_num = 243;
}

function LFM_step_243() {
    display_instruction();
    activate_slider("#bf-lintensity");
    $("#10x-btn").css("cursor", "not-allowed");
    $("#bf-canvas-mid").toggleClass("totally-hidden", false);
    polar_rock_bool ? current_dic = polar_rock_1 :current_dic = polar_cell_1;
    modes_set_img_filters();
    LFM_step_num = 244;
}

function LFM_step_244() {
    display_instruction();
    activate_slider("#bf-focus1");
    LFM_step_num = 245;
}

function LFM_step_245() {
    display_instruction();
    activate_round_btn("#bf-insert-btn3");
    LFM_step_num = 246;
}

function LFM_step_246() {
    display_instruction();
    polar_rock_bool ? current_dic = polar_rock_2 :current_dic = polar_cell_1; 
    modes_set_img_filters();
    activate_slider("#bf-moveslide");
    LFM_step_num = 247;
}

function LFM_step_247() {
    display_instruction();
    $("#white-btn").toggleClass("totally-hidden", true);
    $("#lut-btn").toggleClass("totally-hidden", true);
    activate_sqr_btn("#imgsoft-btn");
    $("#close-imaging").toggleClass("totally-hidden", false);
    LFM_step_num = 248;
}

function LFM_step_248() {
    display_instruction();
    $("#imgsoft-btn").css("cursor", "not-allowed"); 
    activate_slider("#exposure");
    deactivate_slider("#bf-lintensity");
    $("#exposure-vals p").toggleClass("label-disabled", false);
    activate_sqr_btn("#bf-capture-btn");
    LFM_step_num = 249;
}

function LFM_step_249() {
    display_instruction();
    $("#exposure").toggleClass("current-slider", false);
    $("#sample-plate").toggleClass("totally-hidden", false);
    $("#polar-samples").toggleClass("totally-hidden", false);
    polar_rock_bool ? $(".polar-cell-sample").toggleClass("totally-hidden", false) : $(".polar-rock-sample").toggleClass("totally-hidden", false);
    if(polar_rock_bool){
        $("#polar-rock").css("filter", "none");
        $("#polar-rock").attr("transform", "matrix(0.5,0,0,0.3,550,720)");
        dragPattern("#polar-rock", "750 1370", restart_polar, "#polar-rock-rect", true);
   }else {
        $("#polar-cell").css("filter", "none");
        $("#polar-cell").attr("transform", "matrix(0.5,0,0,0.3,550,720)");
        dragPattern("#polar-cell", "120 1370", restart_polar, "#polar-cell-rect", true);
   } 
    LFM_step_num = 250;
    if (!localStorage.getItem('Conf_end')) {
    gtag("event", "level_end", {
        "level_name": "Polarised mode completed - LFM simulator",
        "success": true
      });
      localStorage.setItem('Conf_end', "completed");
  }
}

function LFM_step_250() {
    display_instruction();
    lightPath.innerHTML = dic_lightpath.replace(/@import[^;]+;/g,'');
    dragPattern(".dragsample", "684 626", next_step);
    $('.petri-phase-labels').toggleClass('totally-hidden', true);
    $('.petri-dic-labels').toggleClass('totally-hidden', true);
    $('.petri-dark-labels').toggleClass('totally-hidden', false);
    $("#polar-samples").remove();
    $("div.mode-item").toggleClass("current-control", false);
    $("#bf").toggleClass("totally-hidden", false);
    $("#confocal").toggleClass("totally-hidden", true);
    $("#sted").toggleClass("totally-hidden", true);
    $("#smlm").toggleClass("totally-hidden", true);
    deactivate_sqr_btn("#bf-back-btn");
    dragPattern("#bf-dragsample", "649 745", next_step);
    LFM_step_num = 251;
}

function LFM_step_251() {
    display_instruction();
    activate_sqr_btn("#bf-back-btn");
    activate_sqr_btn("#10x-btn", "#bf-objectives-label");
    LFM_step_num = 252;
}

function LFM_step_252() {
    display_instruction();
    activate_slider("#bf-lintensity");
    $("#10x-btn").css("cursor", "not-allowed");
    $("#bf-canvas-mid").toggleClass("totally-hidden", false);
    current_dic = dark_1;
    modes_set_img_filters();
    LFM_step_num = 253;
}

function LFM_step_253() {
    display_instruction();
    activate_slider("#bf-focus1");
    LFM_step_num = 254;
}

function LFM_step_254() {
    display_instruction();
    activate_round_btn("#bf-insert-btn2");
    $("#bf-insert-btn2").css("cursor", "pointer");
    LFM_step_num = 255;
}

function LFM_step_255() {
    display_instruction();
    phase_randomPercentage = 0.89 + Math.random() * 0.1;
    phase_angleRad = Math.random() * 2 * Math.PI;
    activate_sqr_btn("#eyepiece-btn", "#eyepiece-label");
    $("#bf-insert-btn2").css("cursor", "not-allowed"); 
    LFM_step_num = 256;
}

function LFM_step_256() {
    phase_rings(undefined, undefined, 30);
    display_instruction();
    activate_round_btn("#bf-insert-btn4");
    $("#bf-insert-btn4").css("cursor", "pointer");
    deactivate_slider("#bf-lintensity");
    $("#eyepiece-btn").css("cursor", "not-allowed"); 
    $("#bf-cfocus").slider("value", 30);
    LFM_step_num = 257;
}

function LFM_step_257() {
    phase_rings();
    display_instruction();
    $("#bf-insert-btn4").css("cursor", "not-allowed"); 
    $("#condenser-btn").trigger("click");
    activate_slider("#bf-cfocus");
    LFM_step_num = 258;
}

function LFM_step_258() {
    phase_rings(undefined, undefined, phase_ring_in_focus);
    deactivate_slider("#bf-cfocus");
    display_instruction();
    $("#condenserleft-div").toggleClass("current-control", true);
    activate_condenserPos();
    let rings_x_offset = white_ring_originX - (w_h/2);
    let rings_y_offset = white_ring_originY - (w_h/2);
    rings_incrementX = rings_x_offset;
    rings_incrementY = rings_y_offset;
    // console.log(`FORM STEPS - LFM_step_258 %%%%%%%%% rings_x_offset=${rings_x_offset} --- rings_y_offset=${rings_y_offset} --- white_ring_originX=${white_ring_originX} --- white_ring_originY=${white_ring_originY}`);
    LFM_step_num = 259;
}

function LFM_step_259() {
    display_instruction();
    // white_ring_originX = w_h/2;
    // white_ring_originY = w_h/2;
    $("#condenserleft-div").toggleClass("current-control", false);
    activate_round_btn("#bf-insert-btn4");
    $("#bf-insert-btn4").prop('disabled', false);
    $("#bf-insert-btn4").css("cursor", "pointer");
    LFM_step_num = 260;
}

function LFM_step_260() {
    rings_incrementX = 0;
    rings_incrementY = 0;
    $("#bf-insert-btn4").css("cursor", "not-allowed"); 
    phase_rings(undefined, undefined, 10);
    display_instruction();
    activate_sqr_btn("#eyepiece-btn");
    modes_bright_val = 37;
    $("#bf-lintensity").slider("value", modes_bright_val);
    LFM_step_num = 261;
}

function LFM_step_261() {
    display_instruction();
    $("#eyepiece-btn").css("cursor", "not-allowed");
    $("#imaging-btn").trigger("click");
    current_dic = dark_2;
    modes_set_img_filters(modes_bright_val*1.5);
    activate_slider("#bf-lintensity");
    LFM_step_num = 262;
}

function LFM_step_262() {
    display_instruction();
    $("#eyepiece-btn").css("cursor", "not-allowed");
    $("#white-btn").toggleClass("totally-hidden", true);
    $("#lut-btn").toggleClass("totally-hidden", true);
    activate_sqr_btn("#imgsoft-btn");
    $("#imaging-btn").trigger("click");
    activate_slider("#bf-lintensity"); 
    $("#bf-lintensity").toggleClass("current-slider", false);
    modes_set_img_filters();
    LFM_step_num = 263;
}

function LFM_step_263() {
    display_instruction();
    $("#imgsoft-btn").css("cursor", "not-allowed"); 
    activate_slider("#exposure");
    deactivate_slider("#bf-lintensity");
    $("#exposure-vals p").toggleClass("label-disabled", false);
    activate_sqr_btn("#bf-capture-btn");
    LFM_step_num = 264;
}

function LFM_step_264() {
    display_instruction();
    $("#imaging-modal").toggleClass("totally-hidden", true);
    $("#exposure").slider("value", dic_max_exposure);
    deactivate_sqr_btn("#imgsoft-btn");
    activate_slider("#bf-lintensity"); 
    $("#bf-lintensity").toggleClass("current-slider", false);
    activate_sqr_btn("#40x-btn");
    LFM_step_num = 265;
}

function LFM_step_265() {
    display_instruction();
    current_dic = dark_3;
    popup_exposure_bright_val = 0;
    modes_set_img_filters();
    activate_slider("#bf-lintensity");
    LFM_step_num = 266;
}

function LFM_step_266() {
    display_instruction();
    activate_slider("#bf-focus1");
    LFM_step_num = 267;
}

function LFM_step_267() {
    display_instruction();
    deactivate_slider("#bf-focus1");
    activate_round_btn("#bf-insert-btn3");
    LFM_step_num = 268;
}

function LFM_step_268() {
    display_instruction();
    phase_randomPercentage = 0.89 + Math.random() * 0.1;
    phase_angleRad = Math.random() * 2 * Math.PI;
    activate_sqr_btn("#eyepiece-btn", "#eyepiece-label");
    // $("#bf-insert-btn3").css("cursor", "not-allowed"); 
    LFM_step_num = 269;
}

function LFM_step_269() {
    phase_rings();
    display_instruction();
    activate_round_btn("#bf-insert-btn4");
    $("#bf-insert-btn4").css("cursor", "pointer");
    deactivate_slider("#bf-lintensity");
    $("#eyepiece-btn").css("cursor", "not-allowed"); 
    $("#bf-cfocus").slider("value", 55);
    LFM_step_num = 270;
}

function LFM_step_270() {
    phase_rings();
    display_instruction();
    $("#bf-insert-btn4").css("cursor", "not-allowed"); 
    $("#condenser-btn").trigger("click");
    phase_ring_in_focus = 45;
    activate_slider("#bf-cfocus");
    LFM_step_num = 271;
}

function LFM_step_271() {
    phase_rings(undefined, undefined, phase_ring_in_focus);
    deactivate_slider("#bf-cfocus");
    display_instruction();
    $("#condenserleft-div").toggleClass("current-control", true);
    activate_condenserPos();
    let rings_x_offset = white_ring_originX - (w_h/2);
    let rings_y_offset = white_ring_originY - (w_h/2);
    rings_incrementX = rings_x_offset;
    rings_incrementY = rings_y_offset;
    LFM_step_num = 272;
}

function LFM_step_272() {
    display_instruction();
    $("#condenserleft-div").toggleClass("current-control", false);
    activate_round_btn("#bf-insert-btn4");
    $("#bf-insert-btn4").prop('disabled', false);
    $("#bf-insert-btn4").css("cursor", "pointer");
    LFM_step_num = 273;
}

function LFM_step_273() {
    modes_bright_val = 20;
    $("#bf-lintensity").slider("value", modes_bright_val);
    rings_incrementX = 0;
    rings_incrementY = 0;
    $("#bf-insert-btn4").css("cursor", "not-allowed"); 
    phase_rings(undefined, undefined, 10);
    display_instruction();
    activate_sqr_btn("#eyepiece-btn");
    LFM_step_num = 274;
}

function LFM_step_274() {
    display_instruction();
    $("#eyepiece-btn").css("cursor", "not-allowed");
    $("#imaging-btn").trigger("click");
    current_dic = dark_4;
    dic_true_focus = 70;
    modes_set_img_filters(modes_bright_val*1.5);
    activate_slider("#bf-lintensity");
    LFM_step_num = 275;
}

function LFM_step_275() {
    display_instruction();
    activate_slider("#bf-focus1");
    LFM_step_num = 276;
}

function LFM_step_276() {
    display_instruction();
    deactivate_slider("#bf-focus1");
    $("#eyepiece-btn").css("cursor", "not-allowed");
    $("#white-btn").toggleClass("totally-hidden", true);
    $("#lut-btn").toggleClass("totally-hidden", true);
    activate_sqr_btn("#imgsoft-btn");
    $("#imaging-btn").trigger("click");
    activate_slider("#bf-lintensity"); 
    $("#bf-lintensity").toggleClass("current-slider", false);
    modes_set_img_filters();
    LFM_step_num = 277;
}

function LFM_step_277() {
    display_instruction();
    $("#imgsoft-btn").css("cursor", "not-allowed"); 
    activate_slider("#exposure");
    deactivate_slider("#bf-lintensity");
    $("#exposure-vals p").toggleClass("label-disabled", false);
    activate_sqr_btn("#bf-capture-btn");
    LFM_step_num = 278;
    if (!localStorage.getItem('Conf_end')) {
    gtag("event", "level_end", {
        "level_name": "Dark Field mode completed - LFM simulator",
        "success": true
      });
      localStorage.setItem('Conf_end', "completed");
  }
}

