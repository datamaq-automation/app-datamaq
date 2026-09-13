export interface LecturaScadaPunto {
  timestamp: number
  pW: number
  qVar: number
  sVa: number
  iPromA: number
  vPromV: number
  fp: number
}

export class TelemetryRingBuffer {
  private capacity: number
  private timestamps: Float64Array
  private pW: Float64Array
  private qVar: Float64Array
  private sVa: Float64Array
  private iPromA: Float64Array
  private vPromV: Float64Array
  private fp: Float64Array

  private head = 0
  private size = 0

  constructor(capacity = 3600) {
    this.capacity = capacity
    this.timestamps = new Float64Array(capacity)
    this.pW = new Float64Array(capacity)
    this.qVar = new Float64Array(capacity)
    this.sVa = new Float64Array(capacity)
    this.iPromA = new Float64Array(capacity)
    this.vPromV = new Float64Array(capacity)
    this.fp = new Float64Array(capacity)
  }

  public push(punto: LecturaScadaPunto): void {
    const idx = (this.head + this.size) % this.capacity
    if (this.size === this.capacity) {
      this.head = (this.head + 1) % this.capacity
    } else {
      this.size++
    }

    this.timestamps[idx] = punto.timestamp
    this.pW[idx] = punto.pW
    this.qVar[idx] = punto.qVar
    this.sVa[idx] = punto.sVa
    this.iPromA[idx] = punto.iPromA
    this.vPromV[idx] = punto.vPromV
    this.fp[idx] = punto.fp
  }

  public pushBatch(puntos: LecturaScadaPunto[]): void {
    for (let i = 0; i < puntos.length; i++) {
      const p = puntos[i]
      if (p) this.push(p)
    }
  }

  public getUPlotData(): [Float64Array, Float64Array, Float64Array, Float64Array] {
    const tsOut = new Float64Array(this.size)
    const pOut = new Float64Array(this.size)
    const qOut = new Float64Array(this.size)
    const sOut = new Float64Array(this.size)

    for (let i = 0; i < this.size; i++) {
      const actualIdx = (this.head + i) % this.capacity
      tsOut[i] = this.timestamps[actualIdx] ?? 0
      pOut[i] = this.pW[actualIdx] ?? 0
      qOut[i] = this.qVar[actualIdx] ?? 0
      sOut[i] = this.sVa[actualIdx] ?? 0
    }

    return [tsOut, pOut, qOut, sOut]
  }

  public getSize(): number {
    return this.size
  }

  public getCapacity(): number {
    return this.capacity
  }

  public clear(): void {
    this.head = 0
    this.size = 0
  }
}
