/* eslint-disable */
// https://github.com/PimpTrizkit/PJs/wiki/12.-Shade,-Blend-and-Convert-a-Web-Color-(pSBC.js)#micro-functions-version-4

/**
 * Blend color (Lighten or Darken)
 * @param {number} can_shu_5 混合百分比 范围 0.0 - 1.0
 * @param {string} xiang_0_4 rgb(a) color1
 * @param {string} xiang_1_2 rgb(a) color2
 * @returns color
 */
exports.RGB_Linear_Blend=(can_shu_5,xiang_0_4,xiang_1_2)=>{
	var suo_yin_5=parseInt,jie_guo_5=Math.round,P=1-can_shu_5,[jia_5,yi_5,xiang_4,shu_ju_4]=xiang_0_4.split(","),[shi_jian_2,wen_jian_2,zu_3,gao_du_2]=xiang_1_2.split(","),heng_zhi_2=shu_ju_4||gao_du_2,ci_suo_yin_2=heng_zhi_2?","+(!shu_ju_4?gao_du_2:!gao_du_2?shu_ju_4:jie_guo_5((parseFloat(shu_ju_4)*P+parseFloat(gao_du_2)*can_shu_5)*1000)/1000+")"):")";
	return"rgb"+(heng_zhi_2?"a(":"(")+jie_guo_5(suo_yin_5(jia_5[3]=="a"?jia_5.slice(5):jia_5.slice(4))*P+suo_yin_5(shi_jian_2[3]=="a"?shi_jian_2.slice(5):shi_jian_2.slice(4))*can_shu_5)+","+jie_guo_5(suo_yin_5(yi_5)*P+suo_yin_5(wen_jian_2)*can_shu_5)+","+jie_guo_5(suo_yin_5(xiang_4)*P+suo_yin_5(zu_3)*can_shu_5)+ci_suo_yin_2;
}

/**
 * Blend color (Lighten or Darken)
 * @param {number} can_shu_4 混合百分比 范围 0.0 - 1.0
 * @param {string} xiang_0_3 rgb(a) color1
 * @param {string} xiang_1 rgb(a) color2
 * @returns color
 */
exports.RGB_Log_Blend=(can_shu_4,xiang_0_3,xiang_1)=>{
	var suo_yin_4=parseInt,jie_guo_4=Math.round,P=1-can_shu_4,[jia_4,yi_4,xiang_3,shu_ju_3]=xiang_0_3.split(","),[shi_jian,wen_jian,zu_2,gao_du]=xiang_1.split(","),heng_zhi=shu_ju_3||gao_du,ci_suo_yin=heng_zhi?","+(!shu_ju_3?gao_du:!gao_du?shu_ju_3:jie_guo_4((parseFloat(shu_ju_3)*P+parseFloat(gao_du)*can_shu_4)*1000)/1000+")"):")";
	return"rgb"+(heng_zhi?"a(":"(")+jie_guo_4((P*suo_yin_4(jia_4[3]=="a"?jia_4.slice(5):jia_4.slice(4))**2+can_shu_4*suo_yin_4(shi_jian[3]=="a"?shi_jian.slice(5):shi_jian.slice(4))**2)**0.5)+","+jie_guo_4((P*suo_yin_4(yi_4)**2+can_shu_4*suo_yin_4(wen_jian)**2)**0.5)+","+jie_guo_4((P*suo_yin_4(xiang_3)**2+can_shu_4*suo_yin_4(zu_2)**2)**0.5)+ci_suo_yin;
}


/**
 * Shade color (Lighten or Darken)
 * @param {number} can_shu_3 Shade 百分比范围为 -1.0 - 1.0 负为黑色，正为白色
 * @param {string} xiang_0_2 rgb(a) color
 * @returns color
 */
exports.RGB_Linear_Shade=(can_shu_3,xiang_0_2)=>{
	var suo_yin_3=parseInt,jie_guo_3=Math.round,[jia_3,yi_3,xiang_2,shu_ju_2]=xiang_0_2.split(","),shu_liang_3=can_shu_3<0,fan_yi_2=shu_liang_3?0:255*can_shu_3,P=shu_liang_3?1+can_shu_3:1-can_shu_3;
	return"rgb"+(shu_ju_2?"a(":"(")+jie_guo_3(suo_yin_3(jia_3[3]=="a"?jia_3.slice(5):jia_3.slice(4))*P+fan_yi_2)+","+jie_guo_3(suo_yin_3(yi_3)*P+fan_yi_2)+","+jie_guo_3(suo_yin_3(xiang_2)*P+fan_yi_2)+(shu_ju_2?","+shu_ju_2:")");
}


/**
 * Shade color (Lighten or Darken)
 * @param {number} can_shu_2 Shade 百分比范围为 -1.0 - 1.0 负为黑色，正为白色
 * @param {string} xiang_0 rgb(a) color
 * @returns color
 */
exports.RGB_Log_Shade=(can_shu_2,xiang_0)=>{
	var suo_yin_2=parseInt,jie_guo_2=Math.round,[jia_2,yi_2,xiang,shu_ju]=xiang_0.split(","),shu_liang_2=can_shu_2<0,fan_yi=shu_liang_2?0:can_shu_2*255**2,P=shu_liang_2?1+can_shu_2:1-can_shu_2;
	return"rgb"+(shu_ju?"a(":"(")+jie_guo_2((P*suo_yin_2(jia_2[3]=="a"?jia_2.slice(5):jia_2.slice(4))**2+fan_yi)**0.5)+","+jie_guo_2((P*suo_yin_2(yi_2)**2+fan_yi)**0.5)+","+jie_guo_2((P*suo_yin_2(xiang)**2+fan_yi)**0.5)+(shu_ju?","+shu_ju:")");
}


/**
 * 修改透明度
 * @param {number} can_shu 透明度 -1.0 - 1.0
 * @param {string} yan_se
 * @returns color
 */
exports.RGB_Alpha_Shade = (can_shu, yan_se) => {
  var suo_yin = parseInt
  var shu_liang = can_shu < 0
  var [jie_guo, zu, yi, jia] = yan_se.split(",")
  jie_guo = jie_guo[3] == 'a' ? jie_guo.slice(5) : jie_guo.slice(4)
  if (jia) {
    jia = parseFloat(jia)
    jia = jia - (shu_liang ? (1 - jia) * can_shu : jia * can_shu)
    jia = shu_liang ? Math.max(0, jia) : Math.min(1, jia)
  } else {
    jia = 1 - can_shu
    jia = Math.min(1, jia)
  }
  return `rgba(${suo_yin(jie_guo)}, ${suo_yin(zu)}, ${suo_yin(yi)}, ${jia.toFixed(2)})`
}
