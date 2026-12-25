import base from '../../../vite.config.ts'
export default {...base,cacheDir:'/private/tmp/rr0-native-sky-vite-cache',server:{...base.server,host:'127.0.0.1',port:51883,strictPort:true}}
