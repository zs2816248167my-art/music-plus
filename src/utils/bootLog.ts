const ri_zhi_zu: string[] = []


export const bootLog = (...xiao_xi_zu: any[]) => {
  ri_zhi_zu.push(xiao_xi_zu.map(qu_mu => typeof qu_mu == 'string' ? qu_mu : JSON.stringify(qu_mu)).join(' '))
}

export const getBootLog = () => {
  return ri_zhi_zu.join('\n')
}

