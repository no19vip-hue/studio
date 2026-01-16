"use client";

import { useState, useRef, useCallback } from "react";
import QRCode from "react-qr-code";
import {
  QrCode as QrCodeIcon,
  Download,
  Bot,
  Palette,
  Image as ImageIcon,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  FileImage,
  Trash2,
  Paintbrush,
  Type,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { useToast } from "@/hooks/use-toast";
import type { EnsureQrScannabilityOutput } from "@/ai/flows/ensure-qr-scannability";
import { checkScannability } from "./actions";
import { QrazyLogo } from "@/components/qrazy-logo";

type Level = "L" | "M" | "Q" | "H";

export default function Home() {
  const [qrValue, setQrValue] = useState<string>("https://qrazy.example.com");
  const [fgColor, setFgColor] = useState<string>("#000080");
  const [bgColor, setBgColor] = useState<string>("#FFFFFF");
  const [level, setLevel] = useState<Level>("Q");
  const [logo, setLogo] = useState<string | null>(null);
  const [logoFileName, setLogoFileName] = useState<string | null>(null);
  const [logoSize, setLogoSize] = useState<number>(40);
  const [logoPadding, setLogoPadding] = useState<number>(4);
  const [aiLoading, setAiLoading] = useState<boolean>(false);
  const [aiResult, setAiResult] = useState<EnsureQrScannabilityOutput | null>(
    null
  );

  const qrRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 1024 * 1024) { // 1MB limit
        toast({
          variant: "destructive",
          title: "File too large",
          description: "Please upload a logo smaller than 1MB.",
        });
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setLogo(reader.result as string);
        setLogoFileName(file.name);
      };
      reader.readAsDataURL(file);
    }
  };
  
  const removeLogo = () => {
    setLogo(null);
    setLogoFileName(null);
    const fileInput = document.getElementById('logo-upload') as HTMLInputElement;
    if(fileInput) fileInput.value = '';
  }

  const getSvgDataUrl = useCallback(() => {
    const svg = qrRef.current?.querySelector("svg");
    if (!svg) return null;

    const svgData = new XMLSerializer().serializeToString(svg);
    return "data:image/svg+xml;base64," + btoa(unescape(encodeURIComponent(svgData)));
  }, []);

  const download = useCallback((dataUrl: string, format: "png" | "jpeg" | "svg") => {
    const link = document.createElement("a");
    link.href = dataUrl;
    link.download = `qrazy-code.${format}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }, []);
  
  const handleDownload = useCallback(
    (format: "png" | "jpeg" | "svg") => {
      const svgDataUrl = getSvgDataUrl();
      if (!svgDataUrl) {
        toast({ variant: "destructive", title: "Error", description: "Could not generate QR code image." });
        return;
      }
  
      if (format === "svg") {
        download(svgDataUrl, 'svg');
        return;
      }
  
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d");
      const img = new Image();
      
      img.onload = () => {
        canvas.width = img.width;
        canvas.height = img.height;
        ctx?.drawImage(img, 0, 0);
        const dataUrl = canvas.toDataURL(`image/${format}`);
        download(dataUrl, format);
      };
  
      img.onerror = () => {
        toast({ variant: "destructive", title: "Error", description: "Could not load QR code image for download." });
      }
      
      img.src = svgDataUrl;
    },
    [getSvgDataUrl, download, toast]
  );
  

  const handleAiCheck = async () => {
    setAiLoading(true);
    setAiResult(null);

    const svg = qrRef.current?.querySelector("svg");
    if (!svg) {
      toast({
        variant: "destructive",
        title: "AI Check Failed",
        description: "Could not find the QR code to analyze.",
      });
      setAiLoading(false);
      return;
    }

    // Use canvas to get a PNG data URI for the AI
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    const img = new Image();
    const svgData = new XMLSerializer().serializeToString(svg);
    const svgDataUrl = "data:image/svg+xml;base64," + btoa(unescape(encodeURIComponent(svgData)));

    img.onload = async () => {
        canvas.width = img.width;
        canvas.height = img.height;
        ctx?.drawImage(img, 0, 0);
        const pngDataUri = canvas.toDataURL("image/png");

        let customizations = `Foreground: ${fgColor}, Background: ${bgColor}, Error Correction: ${level}.`;
        if (logo) {
            customizations += ` An embedded logo is present with size ${logoSize}px and padding ${logoPadding}px.`;
        }
        
        try {
            const result = await checkScannability({
                qrCodeDataUri: pngDataUri,
                originalData: qrValue,
                customizations: customizations,
            });
            setAiResult(result);
        } catch (error) {
            console.error(error);
            setAiResult({
                isScannable: false,
                reasoning: "An unexpected error occurred during the AI check.",
                suggestedAdjustments: "Please try again later.",
            });
        } finally {
            setAiLoading(false);
        }
    };
    img.src = svgDataUrl;
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <main className="container mx-auto p-4 md:p-8">
        <header className="text-center mb-8 md:mb-12">
          <div className="inline-block mb-4">
            <QrazyLogo />
          </div>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            A comprehensive tool for generating beautiful and powerful QR codes.
            Customize colors, styles, and embed your logo with ease.
          </p>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-1">
            <Card className="shadow-lg">
              <CardContent className="p-0">
                <Tabs defaultValue="content" className="w-full">
                  <TabsList className="grid w-full grid-cols-3 rounded-b-none rounded-t-lg">
                    <TabsTrigger value="content"><Type className="w-4 h-4 mr-2" />Content</TabsTrigger>
                    <TabsTrigger value="style"><Paintbrush className="w-4 h-4 mr-2"/>Style</TabsTrigger>
                    <TabsTrigger value="logo"><ImageIcon className="w-4 h-4 mr-2"/>Logo</TabsTrigger>
                  </TabsList>
                  
                  <div className="p-6">
                    <TabsContent value="content">
                      <div className="space-y-4">
                        <div>
                          <Label htmlFor="qr-value">Data / URL</Label>
                          <Input
                            id="qr-value"
                            value={qrValue}
                            onChange={(e) => setQrValue(e.target.value)}
                            placeholder="https://example.com"
                          />
                        </div>
                      </div>
                    </TabsContent>

                    <TabsContent value="style">
                      <div className="space-y-6">
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <Label htmlFor="fg-color">Foreground</Label>
                            <Input
                              id="fg-color"
                              type="color"
                              value={fgColor}
                              onChange={(e) => setFgColor(e.target.value)}
                              className="h-12 p-1"
                            />
                          </div>
                          <div>
                            <Label htmlFor="bg-color">Background</Label>
                            <Input
                              id="bg-color"
                              type="color"
                              value={bgColor}
                              onChange={(e) => setBgColor(e.target.value)}
                              className="h-12 p-1"
                            />
                          </div>
                        </div>
                        <div>
                          <Label>Error Correction Level</Label>
                          <Select
                            value={level}
                            onValueChange={(v) => setLevel(v as Level)}
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Select level" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="L">Low (L) - ~7% correction</SelectItem>
                              <SelectItem value="M">Medium (M) - ~15% correction</SelectItem>
                              <SelectItem value="Q">Quartile (Q) - ~25% correction</SelectItem>
                              <SelectItem value="H">High (H) - ~30% correction</SelectItem>
                            </SelectContent>
                          </Select>
                          <p className="text-xs text-muted-foreground mt-2">Higher levels allow for larger logos but store less data.</p>
                        </div>
                      </div>
                    </TabsContent>

                    <TabsContent value="logo">
                      <div className="space-y-4">
                        <div>
                          <Label htmlFor="logo-upload">Upload Logo</Label>
                          <div className="flex items-center gap-2">
                             <Input id="logo-upload" type="file" accept="image/png, image/jpeg, image/svg+xml" onChange={handleLogoUpload} className="flex-grow file:text-primary file:font-semibold"/>
                             {logo && <Button variant="ghost" size="icon" onClick={removeLogo}><Trash2 className="w-4 h-4 text-destructive"/></Button>}
                          </div>
                          {logoFileName && <p className="text-xs text-muted-foreground mt-2 truncate">File: {logoFileName}</p>}
                        </div>

                        {logo && (
                          <div className="space-y-4 pt-4">
                            <div>
                              <Label>Logo Size: {logoSize}px</Label>
                              <Slider
                                value={[logoSize]}
                                onValueChange={(v) => setLogoSize(v[0])}
                                max={100}
                                step={1}
                              />
                            </div>
                            <div>
                              <Label>Logo Padding: {logoPadding}px</Label>
                              <Slider
                                value={[logoPadding]}
                                onValueChange={(v) => setLogoPadding(v[0])}
                                max={20}
                                step={1}
                              />
                            </div>
                          </div>
                        )}
                      </div>
                    </TabsContent>
                  </div>
                </Tabs>
              </CardContent>
            </Card>
          </div>

          <div className="lg:col-span-2 space-y-8">
            <Card className="shadow-lg">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <QrCodeIcon className="text-primary" />
                  QR Code Preview
                </CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col items-center justify-center gap-6">
                <div
                  ref={qrRef}
                  className="p-4 bg-white rounded-lg shadow-inner"
                  style={{ background: bgColor }}
                >
                  <QRCode
                    value={qrValue}
                    bgColor={bgColor}
                    fgColor={fgColor}
                    level={level}
                    size={256}
                    imageSettings={
                      logo
                        ? {
                            src: logo,
                            x: undefined,
                            y: undefined,
                            height: logoSize,
                            width: logoSize,
                            excavate: true,
                          }
                        : undefined
                    }
                  />
                </div>
                <div className="flex gap-2">
                  <Button onClick={() => handleDownload("png")}>
                    <Download className="mr-2" /> PNG
                  </Button>
                  <Button onClick={() => handleDownload("jpeg")}>
                    <Download className="mr-2" /> JPEG
                  </Button>
                  <Button onClick={() => handleDownload("svg")}>
                    <Download className="mr-2" /> SVG
                  </Button>
                </div>
              </CardContent>
            </Card>
            
            <Card className="shadow-lg">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Bot className="text-primary" />
                  Smart Scannability Check
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-muted-foreground text-sm">Our AI will analyze your customized QR code to ensure it remains scannable. This is especially useful when embedding logos.</p>
                <Button onClick={handleAiCheck} disabled={aiLoading}>
                  {aiLoading ? (
                    <Loader2 className="mr-2 animate-spin" />
                  ) : (
                    <Bot className="mr-2" />
                  )}
                  {aiLoading ? "Analyzing..." : "Check Scannability"}
                </Button>
                
                {aiResult && (
                  <Alert variant={aiResult.isScannable ? "default" : "destructive"} className={aiResult.isScannable ? "bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800" : ""}>
                    {aiResult.isScannable ? <CheckCircle2 className="h-4 w-4 text-green-600" /> : <AlertTriangle className="h-4 w-4" />}
                    <AlertTitle className={aiResult.isScannable ? "text-green-800 dark:text-green-300" : ""}>
                      {aiResult.isScannable ? "Scannability Check: Passed" : "Scannability Check: Failed"}
                    </AlertTitle>
                    <AlertDescription>
                      <p className="font-semibold">Reasoning:</p>
                      <p className="mb-2">{aiResult.reasoning}</p>
                      {aiResult.suggestedAdjustments && (
                         <>
                          <p className="font-semibold">Suggestions:</p>
                          <p>{aiResult.suggestedAdjustments}</p>
                         </>
                      )}
                    </AlertDescription>
                  </Alert>
                )}
              </CardContent>
            </Card>

          </div>
        </div>
      </main>
    </div>
  );
}
